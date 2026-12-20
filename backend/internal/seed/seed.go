package seed

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var seedNamespace = uuid.MustParse("f8a3c422-1c4f-4d1f-9a0b-7e12d4a5b601")

// DefaultUserScopes lists all standard scopes granted to regular user accounts.
var DefaultUserScopes = domain.StringList{
	"read:profile",
	"write:profile",
	"read:meals",
	"write:meals",
	"ai:analyze",
	"read:workouts",
	"write:workouts",
}

// DefaultAdminScopes lists all scopes granted to admin accounts.
var DefaultAdminScopes = domain.StringList{
	"read:profile",
	"write:profile",
	"read:meals",
	"write:meals",
	"ai:analyze",
	"read:workouts",
	"write:workouts",
	"admin",
}

// Options controls demo account credentials and environment safeguards.
type Options struct {
	AppEnv        string
	DemoPassword  string
	AdminPassword string
}

// Dataset contains the complete deterministic catalog and demo account fixtures.
type Dataset struct {
	Foods            []domain.FoodReference
	Exercises        []domain.Exercise
	Programs         []domain.WorkoutProgram
	ProgramExercises []domain.WorkoutProgramExercise
	Users            []domain.User
	Profiles         []domain.Profile
}

// DeterministicID generates a stable UUID v5 for idempotent upserts.
func DeterministicID(key string) uuid.UUID {
	return uuid.NewSHA1(seedNamespace, []byte(key))
}

// BuildDataset constructs validated, idempotent seed records with hashed passwords.
func BuildDataset(opts Options) (*Dataset, error) {
	if opts.AppEnv == "production" {
		if opts.DemoPassword == "" || opts.AdminPassword == "" {
			return nil, fmt.Errorf("SEED_DEMO_PASSWORD and SEED_ADMIN_PASSWORD are required in production")
		}
	}
	demoPass := opts.DemoPassword
	if demoPass == "" {
		demoPass = "DemoPass123!"
	}
	adminPass := opts.AdminPassword
	if adminPass == "" {
		adminPass = "AdminPass123!"
	}

	demoHash, err := bcrypt.GenerateFromPassword([]byte(demoPass), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("hash demo password: %w", err)
	}
	adminHash, err := bcrypt.GenerateFromPassword([]byte(adminPass), bcrypt.DefaultCost)
	if err != nil {
		return nil, fmt.Errorf("hash admin password: %w", err)
	}

	foods := []domain.FoodReference{
		{ID: DeterministicID("food:chicken_breast_150"), Name: "Grilled Chicken Breast (150g)", NormalizedName: "grilled chicken breast", ServingUnit: "150g", CaloriesPerServing: 248, ProteinG: 46, CarbsG: 0, FatG: 5, Category: "lean_protein"},
		{ID: DeterministicID("food:jasmine_rice_150"), Name: "Steamed Jasmine Rice (1 cup)", NormalizedName: "steamed jasmine rice", ServingUnit: "150g", CaloriesPerServing: 195, ProteinG: 4, CarbsG: 43, FatG: 1, Category: "carb_staple"},
		{ID: DeterministicID("food:greek_yogurt_banana"), Name: "Greek Yogurt + Banana", NormalizedName: "greek yogurt banana", ServingUnit: "1 bowl", CaloriesPerServing: 215, ProteinG: 22, CarbsG: 28, FatG: 2, Category: "snack_protein"},
		{ID: DeterministicID("food:whey_isolate"), Name: "Whey Isolate Shake (1 scoop)", NormalizedName: "whey isolate shake", ServingUnit: "1 scoop (30g)", CaloriesPerServing: 120, ProteinG: 26, CarbsG: 2, FatG: 1, Category: "supplement"},
		{ID: DeterministicID("food:beef_pho"), Name: "Beef Pho Bowl (Pho Bo)", NormalizedName: "beef pho", ServingUnit: "1 medium bowl", CaloriesPerServing: 460, ProteinG: 34, CarbsG: 56, FatG: 11, Category: "vietnamese_dish"},
		{ID: DeterministicID("food:boiled_eggs_2"), Name: "Boiled Eggs (2 large)", NormalizedName: "boiled eggs", ServingUnit: "2 eggs", CaloriesPerServing: 155, ProteinG: 13, CarbsG: 1, FatG: 11, Category: "whole_protein"},
		{ID: DeterministicID("food:salmon_150"), Name: "Pan-Seared Salmon (150g)", NormalizedName: "pan seared salmon", ServingUnit: "150g", CaloriesPerServing: 312, ProteinG: 33, CarbsG: 0, FatG: 19, Category: "lean_protein"},
		{ID: DeterministicID("food:oats_80"), Name: "Rolled Oats (80g)", NormalizedName: "rolled oats", ServingUnit: "80g dry", CaloriesPerServing: 304, ProteinG: 11, CarbsG: 54, FatG: 5, Category: "carb_staple"},
		{ID: DeterministicID("food:banh_mi_chicken"), Name: "Grilled Chicken Banh Mi", NormalizedName: "chicken banh mi", ServingUnit: "1 sandwich", CaloriesPerServing: 430, ProteinG: 28, CarbsG: 52, FatG: 12, Category: "vietnamese_dish"},
		{ID: DeterministicID("food:bun_thit_nuong"), Name: "Grilled Pork Vermicelli (Bun Thit Nuong)", NormalizedName: "bun thit nuong", ServingUnit: "1 bowl", CaloriesPerServing: 540, ProteinG: 29, CarbsG: 66, FatG: 17, Category: "vietnamese_dish"},
	}

	exercises := []domain.Exercise{
		{ID: DeterministicID("ex:incline-db"), Name: "Incline Dumbbell Press", MuscleGroup: "chest", Equipment: "home_dumbbell", Difficulty: "intermediate", DefaultSets: 3, DefaultReps: "8-10", RestSec: 90, Cue: "Control a 2s eccentric and tuck elbows at roughly 45 degrees."},
		{ID: DeterministicID("ex:barbell-bench"), Name: "Barbell Bench Press", MuscleGroup: "chest", Equipment: "full_gym", Difficulty: "intermediate", DefaultSets: 4, DefaultReps: "6-8", RestSec: 120, Cue: "Retract shoulder blades, drive feet into the floor, touch lower chest."},
		{ID: DeterministicID("ex:push-up"), Name: "Tempo Push-Up", MuscleGroup: "chest", Equipment: "bodyweight", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "12-15", RestSec: 60, Cue: "Keep a rigid plank line and pause briefly just above the floor."},
		{ID: DeterministicID("ex:lat-pulldown"), Name: "Lat Pulldown", MuscleGroup: "back", Equipment: "full_gym", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "10-12", RestSec: 90, Cue: "Pull elbows down toward your hips without swinging your torso."},
		{ID: DeterministicID("ex:one-arm-row"), Name: "Single-Arm Dumbbell Row", MuscleGroup: "back", Equipment: "home_dumbbell", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "10-12", RestSec: 75, Cue: "Brace on the bench and pause 1 second at the top of each pull."},
		{ID: DeterministicID("ex:inverted-row"), Name: "Bodyweight Inverted Row", MuscleGroup: "back", Equipment: "bodyweight", Difficulty: "intermediate", DefaultSets: 3, DefaultReps: "8-12", RestSec: 75, Cue: "Squeeze shoulder blades together and keep hips level."},
		{ID: DeterministicID("ex:barbell-squat"), Name: "Barbell Back Squat", MuscleGroup: "legs", Equipment: "full_gym", Difficulty: "intermediate", DefaultSets: 4, DefaultReps: "6-8", RestSec: 150, Cue: "Brace your core, break at hips and knees together, drive evenly through midfoot."},
		{ID: DeterministicID("ex:goblet-squat"), Name: "Dumbbell Goblet Squat", MuscleGroup: "legs", Equipment: "home_dumbbell", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "10-12", RestSec: 90, Cue: "Keep chest tall and elbows tracking inside the knees."},
		{ID: DeterministicID("ex:bulgarian-split"), Name: "Bulgarian Split Squat", MuscleGroup: "legs", Equipment: "bodyweight", Difficulty: "intermediate", DefaultSets: 3, DefaultReps: "10/leg", RestSec: 75, Cue: "Lean torso slightly forward and lower straight down with control."},
		{ID: DeterministicID("ex:overhead-press"), Name: "Standing Overhead Press", MuscleGroup: "shoulders", Equipment: "full_gym", Difficulty: "intermediate", DefaultSets: 3, DefaultReps: "6-8", RestSec: 120, Cue: "Squeeze glutes and press the bar in a straight vertical path."},
		{ID: DeterministicID("ex:lateral-raise"), Name: "Dumbbell Lateral Raise", MuscleGroup: "shoulders", Equipment: "home_dumbbell", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "12-15", RestSec: 60, Cue: "Lead with slight elbow bend and stop cleanly at shoulder height."},
		{ID: DeterministicID("ex:hammer-curl"), Name: "Dumbbell Hammer Curl", MuscleGroup: "arms", Equipment: "home_dumbbell", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "10-12", RestSec: 60, Cue: "Keep elbows pinned to your sides and avoid leaning back."},
		{ID: DeterministicID("ex:cable-pushdown"), Name: "Triceps Cable Pushdown", MuscleGroup: "arms", Equipment: "full_gym", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "12-15", RestSec: 60, Cue: "Lock shoulders down and extend forearms completely at the bottom."},
		{ID: DeterministicID("ex:dead-bug"), Name: "Controlled Dead Bug", MuscleGroup: "core", Equipment: "bodyweight", Difficulty: "beginner", DefaultSets: 3, DefaultReps: "10/side", RestSec: 45, Cue: "Press lower back gently into the floor throughout every rep."},
	}

	exID := func(key string) uuid.UUID { return DeterministicID("ex:" + key) }
	now := time.Now().UTC()

	programs := []domain.WorkoutProgram{
		{ID: "prog-ul-gym-4d", Name: "Upper / Lower 4-Day", Goal: "cut", ExperienceLevel: "intermediate", Equipment: "full_gym", DaysPerWeek: 4, Summary: "Balanced strength retention split pairing compound lifts with targeted hypertrophy accessories.", IsActive: true, CreatedAt: now, UpdatedAt: now},
		{ID: "prog-fb-db-3d", Name: "Home Dumbbell Full Body 3-Day", Goal: "maintain", ExperienceLevel: "beginner", Equipment: "home_dumbbell", DaysPerWeek: 3, Summary: "Time-efficient 3-day dumbbell progression designed for home recomposition and consistency.", IsActive: true, CreatedAt: now, UpdatedAt: now},
		{ID: "prog-bw-recomp-3d", Name: "Bodyweight Foundations 3-Day", Goal: "maintain", ExperienceLevel: "beginner", Equipment: "bodyweight", DaysPerWeek: 3, Summary: "Zero-equipment calisthenics program emphasizing controlled tempo and core stability.", IsActive: true, CreatedAt: now, UpdatedAt: now},
	}

	programExercises := []domain.WorkoutProgramExercise{
		{ID: DeterministicID("pe:ul:1:bench"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("barbell-bench"), DayIndex: 1, SessionTitle: "Upper Body A", SessionFocus: "Horizontal Push & Pull", Sets: 4, Reps: "6-8", RestSec: 120, SortOrder: 1},
		{ID: DeterministicID("pe:ul:1:pulldown"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("lat-pulldown"), DayIndex: 1, SessionTitle: "Upper Body A", SessionFocus: "Horizontal Push & Pull", Sets: 3, Reps: "10-12", RestSec: 90, SortOrder: 2},
		{ID: DeterministicID("pe:ul:1:lateral"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("lateral-raise"), DayIndex: 1, SessionTitle: "Upper Body A", SessionFocus: "Horizontal Push & Pull", Sets: 3, Reps: "12-15", RestSec: 60, SortOrder: 3},
		{ID: DeterministicID("pe:ul:2:squat"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("barbell-squat"), DayIndex: 2, SessionTitle: "Lower Body A", SessionFocus: "Quad Strength & Core", Sets: 4, Reps: "6-8", RestSec: 150, SortOrder: 1},
		{ID: DeterministicID("pe:ul:2:split"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("bulgarian-split"), DayIndex: 2, SessionTitle: "Lower Body A", SessionFocus: "Quad Strength & Core", Sets: 3, Reps: "10/leg", RestSec: 75, SortOrder: 2},
		{ID: DeterministicID("pe:ul:2:deadbug"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("dead-bug"), DayIndex: 2, SessionTitle: "Lower Body A", SessionFocus: "Quad Strength & Core", Sets: 3, Reps: "10/side", RestSec: 45, SortOrder: 3},
		{ID: DeterministicID("pe:ul:3:ohp"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("overhead-press"), DayIndex: 3, SessionTitle: "Upper Body B", SessionFocus: "Vertical Press & Arms", Sets: 3, Reps: "6-8", RestSec: 120, SortOrder: 1},
		{ID: DeterministicID("pe:ul:3:row"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("one-arm-row"), DayIndex: 3, SessionTitle: "Upper Body B", SessionFocus: "Vertical Press & Arms", Sets: 3, Reps: "10-12", RestSec: 75, SortOrder: 2},
		{ID: DeterministicID("pe:ul:3:pushdown"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("cable-pushdown"), DayIndex: 3, SessionTitle: "Upper Body B", SessionFocus: "Vertical Press & Arms", Sets: 3, Reps: "12-15", RestSec: 60, SortOrder: 3},
		{ID: DeterministicID("pe:ul:4:goblet"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("goblet-squat"), DayIndex: 4, SessionTitle: "Lower Body B", SessionFocus: "Volume & Stability", Sets: 3, Reps: "10-12", RestSec: 90, SortOrder: 1},
		{ID: DeterministicID("pe:ul:4:curl"), ProgramID: "prog-ul-gym-4d", ExerciseID: exID("hammer-curl"), DayIndex: 4, SessionTitle: "Lower Body B", SessionFocus: "Volume & Stability", Sets: 3, Reps: "10-12", RestSec: 60, SortOrder: 2},

		{ID: DeterministicID("pe:db:1:incline"), ProgramID: "prog-fb-db-3d", ExerciseID: exID("incline-db"), DayIndex: 1, SessionTitle: "Full Body A", SessionFocus: "Upper Push & Squat", Sets: 3, Reps: "8-10", RestSec: 90, SortOrder: 1},
		{ID: DeterministicID("pe:db:1:row"), ProgramID: "prog-fb-db-3d", ExerciseID: exID("one-arm-row"), DayIndex: 1, SessionTitle: "Full Body A", SessionFocus: "Upper Push & Squat", Sets: 3, Reps: "10-12", RestSec: 75, SortOrder: 2},
		{ID: DeterministicID("pe:db:1:goblet"), ProgramID: "prog-fb-db-3d", ExerciseID: exID("goblet-squat"), DayIndex: 1, SessionTitle: "Full Body A", SessionFocus: "Upper Push & Squat", Sets: 3, Reps: "10-12", RestSec: 90, SortOrder: 3},

		{ID: DeterministicID("pe:bw:1:pushup"), ProgramID: "prog-bw-recomp-3d", ExerciseID: exID("push-up"), DayIndex: 1, SessionTitle: "Calisthenics A", SessionFocus: "Core & Bodyweight Control", Sets: 3, Reps: "12-15", RestSec: 60, SortOrder: 1},
		{ID: DeterministicID("pe:bw:1:invrow"), ProgramID: "prog-bw-recomp-3d", ExerciseID: exID("inverted-row"), DayIndex: 1, SessionTitle: "Calisthenics A", SessionFocus: "Core & Bodyweight Control", Sets: 3, Reps: "8-12", RestSec: 75, SortOrder: 2},
		{ID: DeterministicID("pe:bw:1:deadbug"), ProgramID: "prog-bw-recomp-3d", ExerciseID: exID("dead-bug"), DayIndex: 1, SessionTitle: "Calisthenics A", SessionFocus: "Core & Bodyweight Control", Sets: 3, Reps: "10/side", RestSec: 45, SortOrder: 3},
	}

	demoUserID := DeterministicID("user:alex@kcallift.app")
	adminUserID := DeterministicID("user:admin@kcallift.app")

	users := []domain.User{
		{ID: demoUserID, Email: "alex@kcallift.app", PasswordHash: string(demoHash), Role: "user", Scopes: DefaultUserScopes, CreatedAt: now, UpdatedAt: now},
		{ID: adminUserID, Email: "admin@kcallift.app", PasswordHash: string(adminHash), Role: "admin", Scopes: DefaultAdminScopes, CreatedAt: now, UpdatedAt: now},
	}

	profiles := []domain.Profile{
		{
			UserID:              demoUserID,
			DisplayName:         "Alex Morgan",
			Sex:                 "male",
			Age:                 26,
			HeightCM:            174,
			CurrentWeightKG:     74.5,
			ActivityLevel:       "moderate",
			Goal:                "cut",
			ExperienceLevel:     "intermediate",
			Equipment:           "full_gym",
			WorkoutDaysPerWeek:  4,
			BMR:                 1708,
			TDEE:                2647,
			TargetCalories:      2250,
			TargetProteinG:      175,
			TargetCarbsG:        230,
			TargetFatG:          70,
			Timezone:            "Asia/Ho_Chi_Minh",
			OnboardingCompleted: true,
			UpdatedAt:           now,
		},
	}

	return &Dataset{
		Foods:            foods,
		Exercises:        exercises,
		Programs:         programs,
		ProgramExercises: programExercises,
		Users:            users,
		Profiles:         profiles,
	}, nil
}

// Run executes an idempotent transactional seed against PostgreSQL.
func Run(ctx context.Context, db *gorm.DB, opts Options) error {
	ds, err := BuildDataset(opts)
	if err != nil {
		return err
	}

	return db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "normalized_name"}},
			DoUpdates: clause.AssignmentColumns([]string{"name", "serving_unit", "calories_per_serving", "protein_g", "carbs_g", "fat_g", "category"}),
		}).Create(&ds.Foods).Error; err != nil {
			return fmt.Errorf("seed food_references: %w", err)
		}

		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "name"}},
			DoUpdates: clause.AssignmentColumns([]string{"muscle_group", "equipment", "difficulty", "default_sets", "default_reps", "rest_sec", "cue"}),
		}).Create(&ds.Exercises).Error; err != nil {
			return fmt.Errorf("seed exercises: %w", err)
		}

		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "id"}},
			DoUpdates: clause.AssignmentColumns([]string{"name", "goal", "experience_level", "equipment", "days_per_week", "summary", "is_active", "updated_at"}),
		}).Create(&ds.Programs).Error; err != nil {
			return fmt.Errorf("seed workout_programs: %w", err)
		}

		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "program_id"}, {Name: "day_index"}, {Name: "exercise_id"}},
			DoUpdates: clause.AssignmentColumns([]string{"session_title", "session_focus", "sets", "reps", "rest_sec", "sort_order"}),
		}).Create(&ds.ProgramExercises).Error; err != nil {
			return fmt.Errorf("seed workout_program_exercises: %w", err)
		}

		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "email"}},
			DoNothing: true,
		}).Create(&ds.Users).Error; err != nil {
			return fmt.Errorf("seed users: %w", err)
		}

		if err := tx.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "user_id"}},
			DoNothing: true,
		}).Create(&ds.Profiles).Error; err != nil {
			return fmt.Errorf("seed profiles: %w", err)
		}
		return nil
	})
}
