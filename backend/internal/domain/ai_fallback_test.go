package domain

import (
	"testing"

	"github.com/google/uuid"
)

func TestFallbackEstimate(t *testing.T) {
	foods := []FoodReference{
		{
			ID:                 uuid.New(),
			Name:               "Beef Pho Bowl",
			NormalizedName:     "beef pho",
			ServingUnit:        "1 bowl",
			CaloriesPerServing: 460,
			ProteinG:           34,
			CarbsG:             56,
			FatG:               11,
		},
	}

	matched := FallbackEstimate("1 bowl beef pho", foods, "timeout")
	if !matched.IsFallback || len(matched.Items) != 1 || matched.Items[0].Calories != 460 {
		t.Fatalf("unexpected matched fallback: %+v", matched)
	}

	defaultFromCatalog := FallbackEstimate("", foods, "offline")
	if !defaultFromCatalog.IsFallback || defaultFromCatalog.SuggestedTitle != "Beef Pho Bowl" {
		t.Fatalf("expected catalog fallback item, got %+v", defaultFromCatalog)
	}

	unmatched := FallbackEstimate("mystery dish", nil, "offline")
	if !unmatched.IsFallback || len(unmatched.Items) != 1 || unmatched.Items[0].Calories != 480 {
		t.Fatalf("unexpected empty-catalog fallback: %+v", unmatched)
	}
}
