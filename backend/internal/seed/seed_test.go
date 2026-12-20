package seed

import (
	"context"
	"testing"

	"golang.org/x/crypto/bcrypt"
)

func TestBuildDatasetIntegrityAndIdempotency(t *testing.T) {
	if DeterministicID("food:chicken_breast_150") != DeterministicID("food:chicken_breast_150") {
		t.Fatalf("expected deterministic UUIDs to match")
	}

	ds, err := BuildDataset(Options{AppEnv: "development"})
	if err != nil {
		t.Fatalf("BuildDataset failed: %v", err)
	}
	if len(ds.Foods) < 6 || len(ds.Exercises) < 10 || len(ds.Programs) < 3 || len(ds.Users) != 2 {
		t.Fatalf("unexpected dataset sizes: foods=%d exercises=%d programs=%d users=%d",
			len(ds.Foods), len(ds.Exercises), len(ds.Programs), len(ds.Users))
	}

	// Verify unique normalized food names
	seenFoods := make(map[string]bool, len(ds.Foods))
	for _, f := range ds.Foods {
		if seenFoods[f.NormalizedName] {
			t.Fatalf("duplicate normalized food name: %s", f.NormalizedName)
		}
		seenFoods[f.NormalizedName] = true
	}

	// Verify referential integrity for workout_program_exercises
	programIDs := make(map[string]bool, len(ds.Programs))
	for _, p := range ds.Programs {
		programIDs[p.ID] = true
	}
	exerciseIDs := make(map[string]bool, len(ds.Exercises))
	for _, ex := range ds.Exercises {
		exerciseIDs[ex.ID.String()] = true
	}
	for _, pe := range ds.ProgramExercises {
		if !programIDs[pe.ProgramID] {
			t.Fatalf("dangling program_id: %s", pe.ProgramID)
		}
		if !exerciseIDs[pe.ExerciseID.String()] {
			t.Fatalf("dangling exercise_id: %s", pe.ExerciseID)
		}
	}

	// Verify bcrypt hashed passwords and admin scope
	if err := bcrypt.CompareHashAndPassword([]byte(ds.Users[0].PasswordHash), []byte("DemoPass123!")); err != nil {
		t.Fatalf("demo user password hash mismatch: %v", err)
	}
	if ds.Users[1].Role != "admin" {
		t.Fatalf("expected second seeded user to be admin, got %s", ds.Users[1].Role)
	}

	// Verify production safeguard rejects empty seed passwords
	if _, err := BuildDataset(Options{AppEnv: "production"}); err == nil {
		t.Fatalf("expected error when production seed passwords are empty")
	}
	if err := Run(context.Background(), nil, Options{AppEnv: "production"}); err == nil {
		t.Fatalf("expected Run error when production seed passwords are empty")
	}
}
