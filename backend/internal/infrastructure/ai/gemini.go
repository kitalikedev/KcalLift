package ai

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"google.golang.org/genai"
)

const geminiModel = "gemini-2.5-flash"

// GeminiAnalyzer invokes Gemini 2.5 Flash using the unified google.golang.org/genai SDK.
type GeminiAnalyzer struct {
	apiKey string
}

// NewGeminiAnalyzer constructs a Gemini Vision adapter.
func NewGeminiAnalyzer(apiKey string) *GeminiAnalyzer {
	return &GeminiAnalyzer{apiKey: strings.TrimSpace(apiKey)}
}

// Analyze sends optional image bytes and text notes requesting structured JSON nutrition estimates.
func (g *GeminiAnalyzer) Analyze(ctx context.Context, in domain.AnalyzeMealInput) (domain.AnalyzeMealResult, error) {
	if g.apiKey == "" {
		return domain.AnalyzeMealResult{}, fmt.Errorf("GEMINI_API_KEY is not configured")
	}

	client, err := genai.NewClient(ctx, &genai.ClientConfig{
		APIKey:  g.apiKey,
		Backend: genai.BackendGeminiAPI,
	})
	if err != nil {
		return domain.AnalyzeMealResult{}, fmt.Errorf("create genai client: %w", err)
	}

	prompt := "Analyze this meal (international or Vietnamese dishes supported). Return realistic itemized nutrition estimates per single standard serving as JSON matching the schema."
	if strings.TrimSpace(in.Note) != "" {
		prompt += "\nUser note: " + domain.SanitizeText(in.Note)
	}

	parts := []*genai.Part{genai.NewPartFromText(prompt)}
	if len(in.ImageBytes) > 0 && in.MimeType != "" {
		parts = append(parts, genai.NewPartFromBytes(in.ImageBytes, in.MimeType))
	}

	schema := &genai.Schema{
		Type: genai.TypeObject,
		Properties: map[string]*genai.Schema{
			"suggested_title": {Type: genai.TypeString},
			"confidence":      {Type: genai.TypeString, Enum: []string{"high", "medium", "low"}},
			"items": {
				Type: genai.TypeArray,
				Items: &genai.Schema{
					Type: genai.TypeObject,
					Properties: map[string]*genai.Schema{
						"name":         {Type: genai.TypeString},
						"portion_text": {Type: genai.TypeString},
						"calories":     {Type: genai.TypeInteger},
						"protein_g":    {Type: genai.TypeNumber},
						"carbs_g":      {Type: genai.TypeNumber},
						"fat_g":        {Type: genai.TypeNumber},
					},
					Required: []string{"name", "portion_text", "calories", "protein_g", "carbs_g", "fat_g"},
				},
			},
		},
		Required: []string{"suggested_title", "confidence", "items"},
	}

	resp, err := client.Models.GenerateContent(
		ctx,
		geminiModel,
		[]*genai.Content{genai.NewContentFromParts(parts, genai.RoleUser)},
		&genai.GenerateContentConfig{
			ResponseMIMEType: "application/json",
			ResponseSchema:   schema,
		},
	)
	if err != nil {
		return domain.AnalyzeMealResult{}, fmt.Errorf("gemini generate content: %w", err)
	}

	var parsed domain.AnalyzeMealResult
	if err := json.Unmarshal([]byte(resp.Text()), &parsed); err != nil {
		return domain.AnalyzeMealResult{}, fmt.Errorf("parse gemini json: %w", err)
	}
	parsed.IsFallback = false
	return parsed, nil
}

// FallbackEstimate produces a deterministic reference estimate when AI is unavailable or times out.
func FallbackEstimate(note string, foods []domain.FoodReference, reason string) domain.AnalyzeMealResult {
	lower := strings.ToLower(domain.SanitizeText(note))
	items := make([]domain.AnalyzedMealItem, 0, 2)
	for _, f := range foods {
		if lower != "" && (strings.Contains(lower, f.NormalizedName) || strings.Contains(f.NormalizedName, lower)) {
			id := f.ID.String()
			items = append(items, domain.AnalyzedMealItem{
				FoodRefID:   &id,
				Name:        f.Name,
				PortionText: f.ServingUnit,
				Calories:    f.CaloriesPerServing,
				ProteinG:    f.ProteinG,
				CarbsG:      f.CarbsG,
				FatG:        f.FatG,
			})
		}
		if len(items) == 3 {
			break
		}
	}
	if len(items) == 0 && len(foods) > 0 {
		f := foods[0]
		id := f.ID.String()
		items = append(items, domain.AnalyzedMealItem{
			FoodRefID:   &id,
			Name:        f.Name,
			PortionText: f.ServingUnit,
			Calories:    f.CaloriesPerServing,
			ProteinG:    f.ProteinG,
			CarbsG:      f.CarbsG,
			FatG:        f.FatG,
		})
	} else if len(items) == 0 {
		items = append(items, domain.AnalyzedMealItem{
			Name:        "Chicken Rice Bowl (Fallback)",
			PortionText: "1 standard bowl",
			Calories:    480,
			ProteinG:    38,
			CarbsG:      55,
			FatG:        11,
		})
	}

	title := domain.SanitizeText(note)
	if title == "" {
		title = items[0].Name
	}
	r := reason
	return domain.AnalyzeMealResult{
		SuggestedTitle: title,
		Confidence:     "low",
		IsFallback:     true,
		FallbackReason: &r,
		Items:          items,
	}
}
