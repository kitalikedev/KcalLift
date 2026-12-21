package domain

import "math"

// MealFilter holds validated dynamic query parameters for meal history.
type MealFilter struct {
	From     string
	To       string
	MealType string
	MinCal   *int
	MaxCal   *int
	Query    string
	Page     int
	PageSize int
}

// ExerciseFilter holds validated dynamic query parameters for the exercise library.
type ExerciseFilter struct {
	MuscleGroup string
	Equipment   string
	Difficulty  string
	Query       string
}

// MealTotals stores server-calculated aggregate macros for a meal log.
type MealTotals struct {
	Calories int
	ProteinG float64
	CarbsG   float64
	FatG     float64
}

// ComputeMealTotals derives authoritative meal totals from itemized foods and portion multiplier.
func ComputeMealTotals(items []MealItem, multiplier float64) MealTotals {
	var cal float64
	var p, c, f float64
	for _, it := range items {
		cal += float64(it.Calories)
		p += it.ProteinG
		c += it.CarbsG
		f += it.FatG
	}
	return MealTotals{
		Calories: int(math.Round(cal * multiplier)),
		ProteinG: Round1(p * multiplier),
		CarbsG:   Round1(c * multiplier),
		FatG:     Round1(f * multiplier),
	}
}

// Round1 rounds a floating-point macro gram value to one decimal place.
func Round1(v float64) float64 {
	return math.Round(v*10) / 10
}
