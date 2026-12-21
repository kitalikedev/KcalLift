package service

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
)

func isoWeekday(t time.Time) int {
	wd := int(t.Weekday())
	if wd == 0 {
		return 7
	}
	return wd
}

// WeekStartISO returns the Monday ISO date (YYYY-MM-DD) for the supplied date.
func WeekStartISO(t time.Time) string {
	monday := t.AddDate(0, 0, -(isoWeekday(t) - 1))
	return monday.Format("2006-01-02")
}

// ExerciseReader provides read access to the normalized exercise catalog.
type ExerciseReader interface {
	List(ctx context.Context, filter domain.ExerciseFilter) ([]domain.Exercise, error)
}

// WorkoutService handles adaptive recommendations, exercise catalog search, completions, and admin program CRUD.
type WorkoutService interface {
	GetRecommendation(ctx context.Context, userID uuid.UUID, refDate time.Time) (*domain.WorkoutRecommendation, string, error)
	ListExercises(ctx context.Context, filter domain.ExerciseFilter) ([]domain.Exercise, error)
	ListCompletions(ctx context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error)
	MarkComplete(ctx context.Context, userID uuid.UUID, programID string, dayIndex int, weekStart string) (*domain.WorkoutCompletion, error)
	RemoveCompletion(ctx context.Context, userID, completionID uuid.UUID) error
	CreateProgram(ctx context.Context, p *domain.WorkoutProgram) error
	UpdateProgram(ctx context.Context, p *domain.WorkoutProgram) error
	DeleteProgram(ctx context.Context, id string) error
}

type workoutService struct {
	workoutRepo  repository.WorkoutRepository
	profileRepo  DashboardProfileReader
	exerciseRepo ExerciseReader
	scorer       domain.WorkoutScorer
	cache        CacheStore
}

// NewWorkoutService constructs a WorkoutService.
func NewWorkoutService(
	workoutRepo repository.WorkoutRepository,
	profileRepo DashboardProfileReader,
	exerciseRepo ExerciseReader,
	scorer domain.WorkoutScorer,
	cacheStore CacheStore,
) WorkoutService {
	if scorer == nil {
		scorer = domain.NewRuleBasedWorkoutScorer()
	}
	return &workoutService{
		workoutRepo:  workoutRepo,
		profileRepo:  profileRepo,
		exerciseRepo: exerciseRepo,
		scorer:       scorer,
		cache:        cacheStore,
	}
}

func (s *workoutService) GetRecommendation(ctx context.Context, userID uuid.UUID, refDate time.Time) (*domain.WorkoutRecommendation, string, error) {
	weekStart := WeekStartISO(refDate)
	cacheKey := workoutRecUserPrefix(userID.String()) + weekStart
	if cached, ok := cacheGetJSON[domain.WorkoutRecommendation](ctx, s.cache, cacheKey); ok {
		return cached, CacheHit, nil
	}

	profile, err := s.profileRepo.GetByUserID(ctx, userID)
	if err != nil {
		return nil, CacheMiss, err
	}
	programs, err := s.workoutRepo.ListActivePrograms(ctx)
	if err != nil {
		return nil, CacheMiss, err
	}
	best, ok := s.scorer.SelectBest(*profile, programs)
	if !ok {
		return nil, CacheMiss, domain.ErrNotFound
	}
	completions, err := s.workoutRepo.ListCompletions(ctx, userID, weekStart)
	if err != nil {
		return nil, CacheMiss, err
	}
	doneForProgram := make([]domain.WorkoutCompletion, 0, len(completions))
	for _, c := range completions {
		if c.ProgramID == best.ID {
			doneForProgram = append(doneForProgram, c)
		}
	}
	rec := &domain.WorkoutRecommendation{
		Program:           best,
		CompletedThisWeek: len(doneForProgram),
		TargetDaysPerWeek: best.DaysPerWeek,
		Completions:       doneForProgram,
	}
	cacheSetJSON(ctx, s.cache, cacheKey, rec, time.Hour)
	return rec, CacheMiss, nil
}

func (s *workoutService) ListExercises(ctx context.Context, filter domain.ExerciseFilter) ([]domain.Exercise, error) {
	if s.exerciseRepo == nil {
		return []domain.Exercise{}, nil
	}
	return s.exerciseRepo.List(ctx, filter)
}

func (s *workoutService) ListCompletions(ctx context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error) {
	return s.workoutRepo.ListCompletions(ctx, userID, weekStart)
}

func (s *workoutService) MarkComplete(ctx context.Context, userID uuid.UUID, programID string, dayIndex int, weekStart string) (*domain.WorkoutCompletion, error) {
	if weekStart == "" {
		weekStart = WeekStartISO(time.Now().UTC())
	}
	c := &domain.WorkoutCompletion{
		ID:              uuid.New(),
		UserID:          userID,
		ProgramID:       domain.SanitizeText(programID),
		SessionDayIndex: dayIndex,
		WeekStartDate:   weekStart,
		CompletedAt:     time.Now().UTC(),
	}
	if err := s.workoutRepo.UpsertCompletion(ctx, c); err != nil {
		return nil, err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	invalidatePrefix(ctx, s.cache, workoutRecUserPrefix(userID.String()))
	return c, nil
}

func (s *workoutService) RemoveCompletion(ctx context.Context, userID, completionID uuid.UUID) error {
	if err := s.workoutRepo.DeleteCompletionOwned(ctx, userID, completionID); err != nil {
		return err
	}
	invalidatePrefix(ctx, s.cache, dashboardCachePrefix(userID.String()))
	invalidatePrefix(ctx, s.cache, workoutRecUserPrefix(userID.String()))
	return nil
}

func (s *workoutService) CreateProgram(ctx context.Context, p *domain.WorkoutProgram) error {
	now := time.Now().UTC()
	p.ID = domain.SanitizeText(p.ID)
	p.Name = domain.SanitizeText(p.Name)
	p.Summary = domain.SanitizeText(p.Summary)
	p.CreatedAt = now
	p.UpdatedAt = now
	if err := s.workoutRepo.CreateProgram(ctx, p); err != nil {
		return err
	}
	invalidatePrefix(ctx, s.cache, "workout:")
	invalidatePrefix(ctx, s.cache, "dashboard:")
	return nil
}

func (s *workoutService) UpdateProgram(ctx context.Context, p *domain.WorkoutProgram) error {
	p.Name = domain.SanitizeText(p.Name)
	p.Summary = domain.SanitizeText(p.Summary)
	if err := s.workoutRepo.UpdateProgram(ctx, p); err != nil {
		return err
	}
	invalidatePrefix(ctx, s.cache, "workout:")
	invalidatePrefix(ctx, s.cache, "dashboard:")
	return nil
}

func (s *workoutService) DeleteProgram(ctx context.Context, id string) error {
	if err := s.workoutRepo.DeleteProgram(ctx, id); err != nil {
		return err
	}
	invalidatePrefix(ctx, s.cache, "workout:")
	invalidatePrefix(ctx, s.cache, "dashboard:")
	return nil
}
