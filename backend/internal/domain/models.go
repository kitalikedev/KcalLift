package domain

import (
	"database/sql/driver"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
)

// StringList serializes a Go string slice cleanly as a PostgreSQL text[] literal.
type StringList []string

// Value implements driver.Valuer for PostgreSQL text[] columns.
func (s StringList) Value() (driver.Value, error) {
	if len(s) == 0 {
		return "{}", nil
	}
	escaped := make([]string, len(s))
	for i, item := range s {
		r := strings.ReplaceAll(item, `\`, `\\`)
		r = strings.ReplaceAll(r, `"`, `\"`)
		escaped[i] = `"` + r + `"`
	}
	return "{" + strings.Join(escaped, ",") + "}", nil
}

// Scan implements sql.Scanner for PostgreSQL text[] values.
func (s *StringList) Scan(src any) error {
	if src == nil {
		*s = StringList{}
		return nil
	}
	var raw string
	switch v := src.(type) {
	case string:
		raw = v
	case []byte:
		raw = string(v)
	default:
		return fmt.Errorf("cannot scan %T into StringList", src)
	}
	raw = strings.TrimSpace(raw)
	if raw == "" || raw == "{}" {
		*s = StringList{}
		return nil
	}
	if !strings.HasPrefix(raw, "{") || !strings.HasSuffix(raw, "}") {
		return fmt.Errorf("invalid postgres text[] literal: %q", raw)
	}
	inner := raw[1 : len(raw)-1]
	var out []string
	var cur strings.Builder
	inQuotes := false
	escaped := false
	for _, r := range inner {
		if escaped {
			cur.WriteRune(r)
			escaped = false
			continue
		}
		if r == '\\' {
			escaped = true
			continue
		}
		if r == '"' {
			inQuotes = !inQuotes
			continue
		}
		if r == ',' && !inQuotes {
			out = append(out, cur.String())
			cur.Reset()
			continue
		}
		cur.WriteRune(r)
	}
	out = append(out, cur.String())
	*s = StringList(out)
	return nil
}

// User maps to the users table.
type User struct {
	ID           uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	Email        string     `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string     `gorm:"not null" json:"-"`
	Role         string     `gorm:"not null;default:user" json:"role"`
	Scopes       StringList `gorm:"type:text[];not null;default:'{}'" json:"scopes"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
}

// RefreshToken maps to the refresh_tokens table.
type RefreshToken struct {
	ID        uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	UserID    uuid.UUID  `gorm:"type:uuid;index;not null" json:"user_id"`
	TokenHash string     `gorm:"uniqueIndex;not null" json:"-"`
	ExpiresAt time.Time  `gorm:"not null" json:"expires_at"`
	RevokedAt *time.Time `json:"revoked_at,omitempty"`
	CreatedAt time.Time  `json:"created_at"`
}

// Profile maps to the profiles table.
type Profile struct {
	UserID              uuid.UUID `gorm:"type:uuid;primaryKey" json:"user_id"`
	DisplayName         string    `gorm:"not null" json:"display_name"`
	Sex                 string    `gorm:"not null" json:"sex"`
	Age                 int       `gorm:"not null" json:"age"`
	HeightCM            float64   `gorm:"type:numeric(5,2);not null" json:"height_cm"`
	CurrentWeightKG     float64   `gorm:"type:numeric(5,2);not null" json:"current_weight_kg"`
	ActivityLevel       string    `gorm:"not null" json:"activity_level"`
	Goal                string    `gorm:"not null" json:"goal"`
	ExperienceLevel     string    `gorm:"not null" json:"experience_level"`
	Equipment           string    `gorm:"not null" json:"equipment"`
	WorkoutDaysPerWeek  int       `gorm:"not null" json:"workout_days_per_week"`
	BMR                 int       `gorm:"not null" json:"bmr"`
	TDEE                int       `gorm:"not null" json:"tdee"`
	TargetCalories      int       `gorm:"not null" json:"target_calories"`
	TargetProteinG      int       `gorm:"not null" json:"target_protein_g"`
	TargetCarbsG        int       `gorm:"not null" json:"target_carbs_g"`
	TargetFatG          int       `gorm:"not null" json:"target_fat_g"`
	Timezone            string    `gorm:"not null;default:UTC" json:"timezone"`
	OnboardingCompleted bool      `gorm:"not null;default:false" json:"onboarding_completed"`
	UpdatedAt           time.Time `json:"updated_at"`
}

// WeightLog maps to the weight_logs table.
type WeightLog struct {
	ID         uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	UserID     uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_weight_user_date" json:"user_id"`
	WeightKG   float64   `gorm:"type:numeric(5,2);not null" json:"weight_kg"`
	LoggedDate string    `gorm:"type:date;not null;uniqueIndex:idx_weight_user_date" json:"logged_date"`
	Note       string    `gorm:"not null;default:''" json:"note"`
	CreatedAt  time.Time `json:"created_at"`
}

// FoodReference maps to the food_references table.
type FoodReference struct {
	ID                 uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	Name               string    `gorm:"not null" json:"name"`
	NormalizedName     string    `gorm:"uniqueIndex;not null" json:"normalized_name"`
	ServingUnit        string    `gorm:"not null" json:"serving_unit"`
	CaloriesPerServing int       `gorm:"not null" json:"calories_per_serving"`
	ProteinG           float64   `gorm:"type:numeric(6,1);not null" json:"protein_g"`
	CarbsG             float64   `gorm:"type:numeric(6,1);not null" json:"carbs_g"`
	FatG               float64   `gorm:"type:numeric(6,1);not null" json:"fat_g"`
	Category           string    `gorm:"index;not null" json:"category"`
}

// MealLog maps to the meal_logs table.
type MealLog struct {
	ID                uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	UserID            uuid.UUID  `gorm:"type:uuid;index;not null" json:"user_id"`
	LoggedDate        string     `gorm:"type:date;not null" json:"logged_date"`
	MealType          string     `gorm:"not null" json:"meal_type"`
	Title             string     `gorm:"not null" json:"title"`
	Source            string     `gorm:"not null" json:"source"`
	RawNote           string     `gorm:"not null;default:''" json:"raw_note"`
	ImageKey          *string    `json:"image_key,omitempty"`
	AIConfidence      string     `gorm:"not null;default:high" json:"ai_confidence"`
	PortionMultiplier float64    `gorm:"type:numeric(4,2);not null;default:1.0" json:"portion_multiplier"`
	TotalCalories     int        `gorm:"not null" json:"total_calories"`
	TotalProteinG     float64    `gorm:"type:numeric(6,1);not null" json:"total_protein_g"`
	TotalCarbsG       float64    `gorm:"type:numeric(6,1);not null" json:"total_carbs_g"`
	TotalFatG         float64    `gorm:"type:numeric(6,1);not null" json:"total_fat_g"`
	Items             []MealItem `gorm:"foreignKey:MealLogID;constraint:OnDelete:CASCADE" json:"items"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
}

// MealItem maps to the meal_items table.
type MealItem struct {
	ID          uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	MealLogID   uuid.UUID  `gorm:"type:uuid;index;not null" json:"meal_log_id"`
	FoodRefID   *uuid.UUID `gorm:"type:uuid" json:"food_ref_id,omitempty"`
	Name        string     `gorm:"not null" json:"name"`
	PortionText string     `gorm:"not null" json:"portion_text"`
	Calories    int        `gorm:"not null" json:"calories"`
	ProteinG    float64    `gorm:"type:numeric(6,1);not null" json:"protein_g"`
	CarbsG      float64    `gorm:"type:numeric(6,1);not null" json:"carbs_g"`
	FatG        float64    `gorm:"type:numeric(6,1);not null" json:"fat_g"`
	SortOrder   int        `gorm:"not null;default:0" json:"sort_order"`
}

// WorkoutProgram maps to the workout_programs table.
type WorkoutProgram struct {
	ID              string                   `gorm:"primaryKey" json:"id"`
	Name            string                   `gorm:"not null" json:"name"`
	Goal            string                   `gorm:"not null" json:"goal"`
	ExperienceLevel string                   `gorm:"not null" json:"experience_level"`
	Equipment       string                   `gorm:"not null" json:"equipment"`
	DaysPerWeek     int                      `gorm:"not null" json:"days_per_week"`
	Summary         string                   `gorm:"not null" json:"summary"`
	IsActive        bool                     `gorm:"not null;default:true" json:"is_active"`
	Sessions        []WorkoutProgramExercise `gorm:"foreignKey:ProgramID;constraint:OnDelete:CASCADE" json:"sessions,omitempty"`
	CreatedAt       time.Time                `json:"created_at"`
	UpdatedAt       time.Time                `json:"updated_at"`
}

// Exercise maps to the exercises table.
type Exercise struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	Name        string    `gorm:"uniqueIndex;not null" json:"name"`
	MuscleGroup string    `gorm:"not null" json:"muscle_group"`
	Equipment   string    `gorm:"not null" json:"equipment"`
	Difficulty  string    `gorm:"not null" json:"difficulty"`
	DefaultSets int       `gorm:"not null" json:"default_sets"`
	DefaultReps string    `gorm:"not null" json:"default_reps"`
	RestSec     int       `gorm:"not null" json:"rest_sec"`
	Cue         string    `gorm:"not null" json:"cue"`
}

// WorkoutProgramExercise maps to the workout_program_exercises join table.
type WorkoutProgramExercise struct {
	ID           uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	ProgramID    string    `gorm:"not null;uniqueIndex:idx_wpe_unique" json:"program_id"`
	ExerciseID   uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_wpe_unique" json:"exercise_id"`
	DayIndex     int       `gorm:"not null;uniqueIndex:idx_wpe_unique" json:"day_index"`
	SessionTitle string    `gorm:"not null" json:"session_title"`
	SessionFocus string    `gorm:"not null" json:"session_focus"`
	Sets         int       `gorm:"not null" json:"sets"`
	Reps         string    `gorm:"not null" json:"reps"`
	RestSec      int       `gorm:"not null" json:"rest_sec"`
	SortOrder    int       `gorm:"not null;default:0" json:"sort_order"`
	Exercise     Exercise  `gorm:"foreignKey:ExerciseID" json:"exercise"`
}

// WorkoutCompletion maps to the workout_completions table.
type WorkoutCompletion struct {
	ID              uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	UserID          uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_wc_unique" json:"user_id"`
	ProgramID       string    `gorm:"not null;uniqueIndex:idx_wc_unique" json:"program_id"`
	SessionDayIndex int       `gorm:"not null;uniqueIndex:idx_wc_unique" json:"session_day_index"`
	WeekStartDate   string    `gorm:"type:date;not null;uniqueIndex:idx_wc_unique" json:"week_start_date"`
	CompletedAt     time.Time `json:"completed_at"`
}
