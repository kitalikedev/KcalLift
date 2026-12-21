package domain

import "strings"

// FallbackEstimate produces a deterministic reference estimate when AI is unavailable or times out.
func FallbackEstimate(note string, foods []FoodReference, reason string) AnalyzeMealResult {
	lower := strings.ToLower(SanitizeText(note))
	items := make([]AnalyzedMealItem, 0, 2)
	for _, f := range foods {
		if lower != "" && (strings.Contains(lower, f.NormalizedName) || strings.Contains(f.NormalizedName, lower)) {
			items = append(items, toAnalyzedMealItem(f))
		}
		if len(items) == 3 {
			break
		}
	}
	if len(items) == 0 && len(foods) > 0 {
		items = append(items, toAnalyzedMealItem(foods[0]))
	} else if len(items) == 0 {
		items = append(items, AnalyzedMealItem{
			Name:        "Chicken Rice Bowl (Fallback)",
			PortionText: "1 standard bowl",
			Calories:    480,
			ProteinG:    38,
			CarbsG:      55,
			FatG:        11,
		})
	}

	title := SanitizeText(note)
	if title == "" {
		title = items[0].Name
	}
	r := reason
	return AnalyzeMealResult{
		SuggestedTitle: title,
		Confidence:     "low",
		IsFallback:     true,
		FallbackReason: &r,
		Items:          items,
	}
}

func toAnalyzedMealItem(f FoodReference) AnalyzedMealItem {
	id := f.ID.String()
	return AnalyzedMealItem{
		FoodRefID:   &id,
		Name:        f.Name,
		PortionText: f.ServingUnit,
		Calories:    f.CaloriesPerServing,
		ProteinG:    f.ProteinG,
		CarbsG:      f.CarbsG,
		FatG:        f.FatG,
	}
}
