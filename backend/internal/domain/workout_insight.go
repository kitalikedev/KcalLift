package domain

import (
	"fmt"
	"math"
	"sort"
)

// ScoredWorkoutProgram wraps a program with its deterministic rule-based fit score.
type ScoredWorkoutProgram struct {
	WorkoutProgram
	MatchScore int `json:"match_score"`
}

// WorkoutRecommendation returns the top-ranked program and weekly completion progress.
type WorkoutRecommendation struct {
	Program            ScoredWorkoutProgram `json:"program"`
	CompletedThisWeek  int                  `json:"completed_this_week"`
	TargetDaysPerWeek  int                  `json:"target_days_per_week"`
	Completions        []WorkoutCompletion  `json:"completions"`
}

// WorkoutScorer implements the Strategy pattern for adaptive split recommendation.
type WorkoutScorer interface {
	Score(profile Profile, program WorkoutProgram) int
	SelectBest(profile Profile, programs []WorkoutProgram) (ScoredWorkoutProgram, bool)
}

// RuleBasedWorkoutScorer scores programs from equipment, goal, experience, and weekly days.
type RuleBasedWorkoutScorer struct{}

// NewRuleBasedWorkoutScorer constructs the default workout scorer.
func NewRuleBasedWorkoutScorer() WorkoutScorer {
	return RuleBasedWorkoutScorer{}
}

// Score returns a deterministic 0-100 match score.
func (RuleBasedWorkoutScorer) Score(profile Profile, program WorkoutProgram) int {
	score := 0
	if program.Equipment == profile.Equipment {
		score += 40
	} else if program.Equipment == "bodyweight" {
		score += 18
	} else if profile.Equipment == "full_gym" && program.Equipment == "home_dumbbell" {
		score += 24
	}
	if program.Goal == profile.Goal {
		score += 30
	} else if program.Goal == "maintain" {
		score += 15
	}
	if program.ExperienceLevel == profile.ExperienceLevel {
		score += 20
	} else {
		score += 8
	}
	diff := int(math.Abs(float64(program.DaysPerWeek - profile.WorkoutDaysPerWeek)))
	if diff == 0 {
		score += 10
	} else if diff == 1 {
		score += 5
	}
	if score > 100 {
		return 100
	}
	return score
}

// SelectBest picks the highest-scoring active program for the user profile.
func (s RuleBasedWorkoutScorer) SelectBest(profile Profile, programs []WorkoutProgram) (ScoredWorkoutProgram, bool) {
	var best ScoredWorkoutProgram
	found := false
	for _, p := range programs {
		if !p.IsActive {
			continue
		}
		sc := s.Score(profile, p)
		if !found || sc > best.MatchScore || (sc == best.MatchScore && p.ID < best.ID) {
			best = ScoredWorkoutProgram{WorkoutProgram: p, MatchScore: sc}
			found = true
		}
	}
	return best, found
}

// TrainingContext summarizes today's linked training status for Closed-Loop Sync.
type TrainingContext struct {
	IsTrainingDay  bool   `json:"is_training_day"`
	CompletedToday bool   `json:"completed_today"`
	ProgramName    string `json:"program_name"`
	SessionTitle   string `json:"session_title"`
}

// DailyInsight delivers a deterministic 0ms nutrition cue linked to training status.
type DailyInsight struct {
	Headline    string          `json:"headline"`
	Detail      string          `json:"detail"`
	Suggestions []FoodReference `json:"suggestions"`
}

// DailyTrendPoint captures calorie intake for one day of the 7-day trend chart.
type DailyTrendPoint struct {
	Date     string `json:"date"`
	Label    string `json:"label"`
	Calories int    `json:"calories"`
}

// DashboardSummary is served by GET /api/v1/dashboard/summary.
type DashboardSummary struct {
	Date              string            `json:"date"`
	TargetCalories    int               `json:"target_calories"`
	ConsumedCalories  int               `json:"consumed_calories"`
	RemainingCalories int               `json:"remaining_calories"`
	TargetProteinG    int               `json:"target_protein_g"`
	ConsumedProteinG  float64           `json:"consumed_protein_g"`
	TargetCarbsG      int               `json:"target_carbs_g"`
	ConsumedCarbsG    float64           `json:"consumed_carbs_g"`
	TargetFatG        int               `json:"target_fat_g"`
	ConsumedFatG      float64           `json:"consumed_fat_g"`
	SevenDayTrend     []DailyTrendPoint `json:"seven_day_trend"`
	TrainingContext   TrainingContext   `json:"training_context"`
	DailyInsight      DailyInsight      `json:"daily_insight"`
}

// DailyInsightEngine computes deterministic nutrition suggestions without external AI calls.
type DailyInsightEngine interface {
	Generate(profile Profile, ctx TrainingContext, remainingCalories int, remainingProteinG float64, foods []FoodReference) DailyInsight
}

// ClosedLoopInsightEngine pairs workout day status with protein-gap suggestions.
type ClosedLoopInsightEngine struct{}

// NewClosedLoopInsightEngine constructs the default deterministic insight engine.
func NewClosedLoopInsightEngine() DailyInsightEngine {
	return ClosedLoopInsightEngine{}
}

// Generate computes a single headline, detail sentence, and up to 2 high-protein food suggestions.
func (ClosedLoopInsightEngine) Generate(
	_ Profile,
	ctx TrainingContext,
	remainingCalories int,
	remainingProteinG float64,
	foods []FoodReference,
) DailyInsight {
	headline := "Rest Day"
	if ctx.IsTrainingDay {
		headline = fmt.Sprintf("Training Day • %s", ctx.SessionTitle)
	}

	candidates := make([]FoodReference, len(foods))
	copy(candidates, foods)
	sort.SliceStable(candidates, func(i, j int) bool {
		if candidates[i].ProteinG != candidates[j].ProteinG {
			return candidates[i].ProteinG > candidates[j].ProteinG
		}
		return candidates[i].CaloriesPerServing < candidates[j].CaloriesPerServing
	})

	suggestions := make([]FoodReference, 0, 2)
	for _, f := range candidates {
		if f.ProteinG >= 12 {
			suggestions = append(suggestions, f)
		}
		if len(suggestions) == 2 {
			break
		}
	}

	var detail string
	if remainingProteinG <= 0 {
		detail = fmt.Sprintf("Daily protein target hit. Stay steady with %d kcal remaining today.", maxInt(0, remainingCalories))
	} else if ctx.IsTrainingDay {
		detail = fmt.Sprintf("%.0fg protein remaining to support recovery for %s (%d kcal left).", remainingProteinG, ctx.SessionTitle, maxInt(0, remainingCalories))
	} else {
		detail = fmt.Sprintf("%.0fg protein remaining today. Keep recovery lean with %d kcal left.", remainingProteinG, maxInt(0, remainingCalories))
	}

	return DailyInsight{
		Headline:    headline,
		Detail:      detail,
		Suggestions: suggestions,
	}
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}
