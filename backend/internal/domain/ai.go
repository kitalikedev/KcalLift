package domain

import "context"

// AnalyzeMealInput carries validated image bytes and/or natural-language meal notes.
type AnalyzeMealInput struct {
	Note          string
	ImageBytes    []byte
	MimeType      string
	ForceFallback bool
}

// AnalyzedMealItem represents one parsed food item returned by vision or fallback analysis.
type AnalyzedMealItem struct {
	FoodRefID   *string `json:"food_ref_id,omitempty"`
	Name        string  `json:"name"`
	PortionText string  `json:"portion_text"`
	Calories    int     `json:"calories"`
	ProteinG    float64 `json:"protein_g"`
	CarbsG      float64 `json:"carbs_g"`
	FatG        float64 `json:"fat_g"`
}

// AnalyzeMealResult is returned by POST /api/v1/ai/analyze-meal.
type AnalyzeMealResult struct {
	SuggestedTitle string             `json:"suggested_title"`
	Confidence     string             `json:"confidence"`
	IsFallback     bool               `json:"is_fallback"`
	FallbackReason *string            `json:"fallback_reason,omitempty"`
	ImageKey       *string            `json:"image_key,omitempty"`
	Items          []AnalyzedMealItem `json:"items"`
}

// VisionAnalyzer implements the Adapter pattern for meal nutrition analysis.
type VisionAnalyzer interface {
	Analyze(ctx context.Context, in AnalyzeMealInput) (AnalyzeMealResult, error)
}

// ObjectStorage implements the Adapter pattern for meal image persistence.
type ObjectStorage interface {
	PutObject(ctx context.Context, key, contentType string, data []byte) error
}
