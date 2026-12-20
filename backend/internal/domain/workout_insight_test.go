package domain

import (
	"strings"
	"testing"
)

func TestWorkoutScorerAndSelectBest(t *testing.T) {
	scorer := NewRuleBasedWorkoutScorer()
	profile := Profile{
		Goal:               "cut",
		ExperienceLevel:    "intermediate",
		Equipment:          "full_gym",
		WorkoutDaysPerWeek: 4,
	}
	programs := []WorkoutProgram{
		{ID: "bw", Equipment: "bodyweight", Goal: "maintain", ExperienceLevel: "beginner", DaysPerWeek: 3, IsActive: true},
		{ID: "ul-gym", Equipment: "full_gym", Goal: "cut", ExperienceLevel: "intermediate", DaysPerWeek: 4, IsActive: true},
		{ID: "inactive", Equipment: "full_gym", Goal: "cut", ExperienceLevel: "intermediate", DaysPerWeek: 4, IsActive: false},
	}

	best, ok := scorer.SelectBest(profile, programs)
	if !ok {
		t.Fatalf("expected best program to be found")
	}
	if best.ID != "ul-gym" || best.MatchScore != 100 {
		t.Fatalf("expected ul-gym with score 100, got %+v", best)
	}
}

func TestClosedLoopInsightEngine(t *testing.T) {
	engine := NewClosedLoopInsightEngine()
	foods := []FoodReference{
		{Name: "Steamed Jasmine Rice", ProteinG: 4, CaloriesPerServing: 195},
		{Name: "Greek Yogurt", ProteinG: 22, CaloriesPerServing: 215},
		{Name: "Grilled Chicken Breast", ProteinG: 46, CaloriesPerServing: 248},
	}

	insight := engine.Generate(
		Profile{},
		TrainingContext{IsTrainingDay: true, SessionTitle: "Upper Body A"},
		600,
		38,
		foods,
	)
	if !strings.Contains(insight.Headline, "Upper Body A") {
		t.Fatalf("expected training session headline, got %q", insight.Headline)
	}
	if len(insight.Suggestions) != 2 || insight.Suggestions[0].Name != "Grilled Chicken Breast" {
		t.Fatalf("expected top protein foods, got %+v", insight.Suggestions)
	}

	hit := engine.Generate(Profile{}, TrainingContext{IsTrainingDay: false}, 400, -5, foods)
	if hit.Headline != "Rest Day" || !strings.Contains(hit.Detail, "target hit") {
		t.Fatalf("unexpected rest day target hit insight: %+v", hit)
	}
}
