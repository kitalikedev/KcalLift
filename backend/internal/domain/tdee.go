package domain

import (
	"fmt"
	"math"
)

// TDEEInput contains body metrics and goal inputs for target calculation.
type TDEEInput struct {
	Sex           string  `json:"sex"`
	Age           int     `json:"age"`
	HeightCM      float64 `json:"height_cm"`
	WeightKG      float64 `json:"weight_kg"`
	ActivityLevel string  `json:"activity_level"`
	Goal          string  `json:"goal"`
}

// TDEETargets holds calculated BMR, TDEE, calorie budget, and macro gram targets.
type TDEETargets struct {
	BMR            int `json:"bmr"`
	TDEE           int `json:"tdee"`
	TargetCalories int `json:"target_calories"`
	TargetProteinG int `json:"target_protein_g"`
	TargetCarbsG   int `json:"target_carbs_g"`
	TargetFatG     int `json:"target_fat_g"`
}

// TDEECalculator implements the Strategy pattern for nutrition target calculation.
type TDEECalculator interface {
	Calculate(in TDEEInput) (TDEETargets, error)
}

// MifflinStJeorCalculator computes BMR/TDEE using the Mifflin-St Jeor equation.
type MifflinStJeorCalculator struct{}

// NewMifflinStJeorCalculator returns the default TDEE calculation strategy.
func NewMifflinStJeorCalculator() TDEECalculator {
	return MifflinStJeorCalculator{}
}

var activityMultipliers = map[string]float64{
	"sedentary":   1.2,
	"light":       1.375,
	"moderate":    1.55,
	"active":      1.725,
	"very_active": 1.9,
}

var goalCalorieDeltas = map[string]int{
	"cut":      -400,
	"maintain": 0,
	"bulk":     250,
}

// Calculate derives BMR, TDEE, safe calorie targets, and macro grams.
func (MifflinStJeorCalculator) Calculate(in TDEEInput) (TDEETargets, error) {
	if in.Sex != "male" && in.Sex != "female" {
		return TDEETargets{}, fmt.Errorf("%w: invalid sex %q", ErrValidation, in.Sex)
	}
	if in.Age < 13 || in.Age > 100 {
		return TDEETargets{}, fmt.Errorf("%w: age %d out of range", ErrValidation, in.Age)
	}
	if in.HeightCM < 100 || in.HeightCM > 250 {
		return TDEETargets{}, fmt.Errorf("%w: height_cm %.2f out of range", ErrValidation, in.HeightCM)
	}
	if in.WeightKG < 30 || in.WeightKG > 300 {
		return TDEETargets{}, fmt.Errorf("%w: weight_kg %.2f out of range", ErrValidation, in.WeightKG)
	}
	mult, ok := activityMultipliers[in.ActivityLevel]
	if !ok {
		return TDEETargets{}, fmt.Errorf("%w: invalid activity_level %q", ErrValidation, in.ActivityLevel)
	}
	delta, ok := goalCalorieDeltas[in.Goal]
	if !ok {
		return TDEETargets{}, fmt.Errorf("%w: invalid goal %q", ErrValidation, in.Goal)
	}

	rawBMR := 10*in.WeightKG + 6.25*in.HeightCM - 5*float64(in.Age)
	minCalories := 1400
	if in.Sex == "male" {
		rawBMR += 5
	} else {
		rawBMR -= 161
		minCalories = 1200
	}

	bmr := int(math.Round(rawBMR))
	tdee := int(math.Round(rawBMR * mult))
	targetCalories := tdee + delta
	if targetCalories < minCalories {
		targetCalories = minCalories
	}

	proteinFactor := 2.0
	if in.Goal == "cut" {
		proteinFactor = 2.2
	}
	proteinG := int(math.Round(in.WeightKG * proteinFactor))
	fatG := int(math.Round((float64(targetCalories) * 0.27) / 9.0))
	if fatG < 40 {
		fatG = 40
	}
	remainingCal := targetCalories - proteinG*4 - fatG*9
	carbsG := int(math.Round(float64(remainingCal) / 4.0))
	if carbsG < 50 {
		carbsG = 50
	}

	return TDEETargets{
		BMR:            bmr,
		TDEE:           tdee,
		TargetCalories: targetCalories,
		TargetProteinG: proteinG,
		TargetCarbsG:   carbsG,
		TargetFatG:     fatG,
	}, nil
}
