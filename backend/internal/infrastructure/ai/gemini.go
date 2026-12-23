package ai

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"sync"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"google.golang.org/genai"
)

const geminiModel = "gemini-3.5-flash-lite"

var mealAnalysisSchema = &genai.Schema{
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

// GeminiAnalyzer invokes Gemini 3.5 Flash-Lite using a reused google.golang.org/genai SDK client.
type GeminiAnalyzer struct {
	apiKey string
	mu     sync.Mutex
	client *genai.Client
}

// NewGeminiAnalyzer constructs a Gemini Vision adapter.
func NewGeminiAnalyzer(apiKey string) *GeminiAnalyzer {
	return &GeminiAnalyzer{apiKey: strings.TrimSpace(apiKey)}
}

func (g *GeminiAnalyzer) getClient() (*genai.Client, error) {
	g.mu.Lock()
	defer g.mu.Unlock()
	if g.client != nil {
		return g.client, nil
	}
	// Use background context so singleton initialization never inherits the first request's timeout.
	client, err := genai.NewClient(context.Background(), &genai.ClientConfig{
		APIKey:  g.apiKey,
		Backend: genai.BackendGeminiAPI,
	})
	if err != nil {
		return nil, fmt.Errorf("create genai client: %w", err)
	}
	g.client = client
	return g.client, nil
}

// Analyze sends optional image bytes and text notes requesting structured JSON nutrition estimates.
func (g *GeminiAnalyzer) Analyze(ctx context.Context, in domain.AnalyzeMealInput) (domain.AnalyzeMealResult, error) {
	if g.apiKey == "" {
		return domain.AnalyzeMealResult{}, fmt.Errorf("GEMINI_API_KEY is not configured")
	}

	client, err := g.getClient()
	if err != nil {
		return domain.AnalyzeMealResult{}, err
	}

	prompt := "Analyze this meal (international or Vietnamese dishes supported). Return realistic itemized nutrition estimates per single standard serving as JSON matching the schema."
	if strings.TrimSpace(in.Note) != "" {
		prompt += "\nUser note: " + domain.SanitizeText(in.Note)
	}

	parts := []*genai.Part{genai.NewPartFromText(prompt)}
	if len(in.ImageBytes) > 0 && in.MimeType != "" {
		parts = append(parts, genai.NewPartFromBytes(in.ImageBytes, in.MimeType))
	}

	resp, err := client.Models.GenerateContent(
		ctx,
		geminiModel,
		[]*genai.Content{genai.NewContentFromParts(parts, genai.RoleUser)},
		&genai.GenerateContentConfig{
			ResponseMIMEType: "application/json",
			ResponseSchema:   mealAnalysisSchema,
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
