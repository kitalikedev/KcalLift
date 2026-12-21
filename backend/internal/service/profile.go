package service

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
)

// UpdateProfileInput captures editable body metrics, training preferences, and optional target overrides.
type UpdateProfileInput struct {
	DisplayName         string
	Sex                 string
	Age                 int
	HeightCM            float64
	CurrentWeightKG     float64
	ActivityLevel       string
	Goal                string
	ExperienceLevel     string
	Equipment           string
	WorkoutDaysPerWeek  int
	Timezone            string
	OnboardingCompleted bool
	TargetCalories      *int
	TargetProteinG      *int
	TargetCarbsG        *int
	TargetFatG          *int
}

// LogWeightInput captures a daily weight check-in entry.
type LogWeightInput struct {
	WeightKG   float64
	LoggedDate string
	Note       string
}

// WeightLogResult returns both the saved weight entry and synced profile targets.
type WeightLogResult struct {
	WeightLog domain.WeightLog `json:"weight_log"`
	Profile   domain.Profile   `json:"profile"`
}

// ProfileService orchestrates TDEE calculation, profile updates, and weight logging.
type ProfileService interface {
	Get(ctx context.Context, userID uuid.UUID) (*domain.Profile, error)
	Update(ctx context.Context, userID uuid.UUID, in UpdateProfileInput) (*domain.Profile, error)
	ListWeights(ctx context.Context, userID uuid.UUID, limit int) ([]domain.WeightLog, error)
	LogWeight(ctx context.Context, userID uuid.UUID, in LogWeightInput) (*WeightLogResult, error)
}

type profileService struct {
	repo  repository.ProfileRepository
	calc  domain.TDEECalculator
	cache CacheInvalidator
}

// NewProfileService constructs a ProfileService using the injected repository, TDEE strategy, and cache invalidator.
func NewProfileService(repo repository.ProfileRepository, calc domain.TDEECalculator, cacheInvalidator CacheInvalidator) ProfileService {
	if calc == nil {
		calc = domain.NewMifflinStJeorCalculator()
	}
	return &profileService{repo: repo, calc: calc, cache: cacheInvalidator}
}

func (s *profileService) Get(ctx context.Context, userID uuid.UUID) (*domain.Profile, error) {
	return s.repo.GetByUserID(ctx, userID)
}

func (s *profileService) Update(ctx context.Context, userID uuid.UUID, in UpdateProfileInput) (*domain.Profile, error) {
	targets, err := s.calc.Calculate(domain.TDEEInput{
		Sex:           in.Sex,
		Age:           in.Age,
		HeightCM:      in.HeightCM,
		WeightKG:      in.CurrentWeightKG,
		ActivityLevel: in.ActivityLevel,
		Goal:          in.Goal,
	})
	if err != nil {
		return nil, err
	}

	targetCal := targets.TargetCalories
	targetPro := targets.TargetProteinG
	targetCarb := targets.TargetCarbsG
	targetFat := targets.TargetFatG
	if in.TargetCalories != nil && *in.TargetCalories >= 1200 {
		targetCal = *in.TargetCalories
	}
	if in.TargetProteinG != nil && *in.TargetProteinG >= 40 {
		targetPro = *in.TargetProteinG
	}
	if in.TargetCarbsG != nil && *in.TargetCarbsG >= 20 {
		targetCarb = *in.TargetCarbsG
	}
	if in.TargetFatG != nil && *in.TargetFatG >= 25 {
		targetFat = *in.TargetFatG
	}

	tz := domain.SanitizeText(in.Timezone)
	if tz == "" {
		tz = "UTC"
	}

	profile := &domain.Profile{
		UserID:              userID,
		DisplayName:         domain.SanitizeText(in.DisplayName),
		Sex:                 in.Sex,
		Age:                 in.Age,
		HeightCM:            in.HeightCM,
		CurrentWeightKG:     in.CurrentWeightKG,
		ActivityLevel:       in.ActivityLevel,
		Goal:                in.Goal,
		ExperienceLevel:     in.ExperienceLevel,
		Equipment:           in.Equipment,
		WorkoutDaysPerWeek:  in.WorkoutDaysPerWeek,
		BMR:                 targets.BMR,
		TDEE:                targets.TDEE,
		TargetCalories:      targetCal,
		TargetProteinG:      targetPro,
		TargetCarbsG:        targetCarb,
		TargetFatG:          targetFat,
		Timezone:            tz,
		OnboardingCompleted: in.OnboardingCompleted,
		UpdatedAt:           time.Now().UTC(),
	}
	if err := s.repo.Upsert(ctx, profile); err != nil {
		return nil, err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	invalidatePrefix(ctx, s.cache, workoutRecUserPrefix(userID.String()))
	return profile, nil
}

func (s *profileService) ListWeights(ctx context.Context, userID uuid.UUID, limit int) ([]domain.WeightLog, error) {
	return s.repo.ListWeights(ctx, userID, limit)
}

func (s *profileService) LogWeight(ctx context.Context, userID uuid.UUID, in LogWeightInput) (*WeightLogResult, error) {
	entry := &domain.WeightLog{
		ID:         uuid.New(),
		UserID:     userID,
		WeightKG:   in.WeightKG,
		LoggedDate: in.LoggedDate,
		Note:       domain.SanitizeText(in.Note),
		CreatedAt:  time.Now().UTC(),
	}

	savedEntry, updatedProfile, err := s.repo.LogWeightWithProfileUpdate(ctx, entry, func(p *domain.Profile, weightKG float64) error {
		targets, calcErr := s.calc.Calculate(domain.TDEEInput{
			Sex:           p.Sex,
			Age:           p.Age,
			HeightCM:      p.HeightCM,
			WeightKG:      weightKG,
			ActivityLevel: p.ActivityLevel,
			Goal:          p.Goal,
		})
		if calcErr != nil {
			return calcErr
		}
		p.CurrentWeightKG = weightKG
		p.BMR = targets.BMR
		p.TDEE = targets.TDEE
		p.TargetCalories = targets.TargetCalories
		p.TargetProteinG = targets.TargetProteinG
		p.TargetCarbsG = targets.TargetCarbsG
		p.TargetFatG = targets.TargetFatG
		return nil
	})
	if err != nil {
		return nil, err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	invalidatePrefix(ctx, s.cache, workoutRecUserPrefix(userID.String()))
	return &WeightLogResult{WeightLog: *savedEntry, Profile: *updatedProfile}, nil
}
