package domain

import (
	"encoding/json"
	"os"
	"testing"
)

type tdeeVector struct {
	Name     string      `json:"name"`
	Input    TDEEInput   `json:"input"`
	Expected TDEETargets `json:"expected"`
}

func TestMifflinStJeorVectors(t *testing.T) {
	raw, err := os.ReadFile("testdata/tdee_vectors.json")
	if err != nil {
		t.Fatalf("read test vectors: %v", err)
	}
	var vectors []tdeeVector
	if err := json.Unmarshal(raw, &vectors); err != nil {
		t.Fatalf("unmarshal vectors: %v", err)
	}
	calc := NewMifflinStJeorCalculator()
	for _, vec := range vectors {
		t.Run(vec.Name, func(t *testing.T) {
			got, err := calc.Calculate(vec.Input)
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if got != vec.Expected {
				t.Fatalf("expected %+v, got %+v", vec.Expected, got)
			}
		})
	}
}

func TestMifflinStJeorValidationErrors(t *testing.T) {
	calc := NewMifflinStJeorCalculator()
	invalid := []TDEEInput{
		{Sex: "other", Age: 25, HeightCM: 170, WeightKG: 70, ActivityLevel: "moderate", Goal: "cut"},
		{Sex: "male", Age: 10, HeightCM: 170, WeightKG: 70, ActivityLevel: "moderate", Goal: "cut"},
		{Sex: "male", Age: 25, HeightCM: 80, WeightKG: 70, ActivityLevel: "moderate", Goal: "cut"},
		{Sex: "male", Age: 25, HeightCM: 170, WeightKG: 20, ActivityLevel: "moderate", Goal: "cut"},
		{Sex: "male", Age: 25, HeightCM: 170, WeightKG: 70, ActivityLevel: "extreme", Goal: "cut"},
		{Sex: "male", Age: 25, HeightCM: 170, WeightKG: 70, ActivityLevel: "moderate", Goal: "shred"},
	}
	for _, in := range invalid {
		if _, err := calc.Calculate(in); err == nil {
			t.Fatalf("expected error for invalid input %+v", in)
		}
	}
}
