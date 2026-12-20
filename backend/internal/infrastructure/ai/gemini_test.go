package ai

import (
	"context"
	"testing"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

func TestGeminiMissingKeyAndFallbackEstimate(t *testing.T) {
	g := NewGeminiAnalyzer("")
	if _, err := g.Analyze(context.Background(), domain.AnalyzeMealInput{Note: "pho"}); err == nil {
		t.Fatalf("expected error when GEMINI_API_KEY is missing")
	}

	foods := []domain.FoodReference{
		{ID: uuid.New(), Name: "Beef Pho Bowl", NormalizedName: "beef pho", ServingUnit: "1 bowl", CaloriesPerServing: 460, ProteinG: 34, CarbsG: 56, FatG: 11},
	}
	matched := FallbackEstimate("1 bowl beef pho", foods, "timeout")
	if !matched.IsFallback || len(matched.Items) != 1 || matched.Items[0].Calories != 460 {
		t.Fatalf("unexpected matched fallback: %+v", matched)
	}

	unmatched := FallbackEstimate("mystery dish", nil, "offline")
	if !unmatched.IsFallback || len(unmatched.Items) != 1 {
		t.Fatalf("unexpected empty-catalog fallback: %+v", unmatched)
	}
}
