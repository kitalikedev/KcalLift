package service

import (
	"context"
	"math"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
)

// WeekStartISO returns the Monday ISO date (YYYY-MM-DD) for the supplied date.
func WeekStartISO(t time.Time) string {
	weekday := int(t.Weekday())
	if weekday == 0 {
		weekday = 7
	}
	monday := t.AddDate(0, 0, -(weekday - 1))
	return monday.Format("2006-01-02")
}

// WorkoutService handles adaptive recommendations, session completion tracking, and admin program CRUD.
type WorkoutService interface {
	GetRecommendation(ctx context.Context, userID uuid.UUID, refDate time.Time) (*domain.WorkoutRecommendation, error)
	ListCompletions(ctx context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error)
	MarkComplete(ctx context.Context, userID uuid.UUID, programID string, dayIndex int, weekStart string) (*domain.WorkoutCompletion, error)
	RemoveCompletion(ctx context.Context, userID, completionID uuid.UUID) error
	CreateProgram(ctx context.Context, p *domain.WorkoutProgram) error
	UpdateProgram(ctx context.Context, p *domain.WorkoutProgram) error
	DeleteProgram(ctx context.Context, id string) error
}

type workoutService struct {
	workoutRepo repository.WorkoutRepository
	profileRepo repository.ProfileRepository
	scorer      domain.WorkoutScorer
}

// NewWorkoutService constructs a WorkoutService.
func NewWorkoutService(
	workoutRepo repository.WorkoutRepository,
	profileRepo repository.ProfileRepository,
	scorer domain.WorkoutScorer,
) WorkoutService {
	if scorer == nil {
		scorer = domain.NewRuleBasedWorkoutScorer()
	}
	return &workoutService{workoutRepo: workoutRepo, profileRepo: profileRepo, scorer: scorer}
}

func (s *workoutService) GetRecommendation(ctx context.Context, userID uuid.UUID, refDate time.Time) (*domain.WorkoutRecommendation, error) {
	profile, err := s.profileRepo.GetByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	programs, err := s.workoutRepo.ListActivePrograms(ctx)
	if err != nil {
		return nil, err
	}
	best, ok := s.scorer.SelectBest(*profile, programs)
	if !ok {
		return nil, domain.ErrNotFound
	}
	weekStart := WeekStartISO(refDate)
	completions, err := s.workoutRepo.ListCompletions(ctx, userID, weekStart)
	if err != nil {
		return nil, err
	}
	doneForProgram := make([]domain.WorkoutCompletion, 0, len(completions))
	for _, c := range completions {
		if c.ProgramID == best.ID {
			doneForProgram = append(doneForProgram, c)
		}
	}
	return &domain.WorkoutRecommendation{
		Program:           best,
		CompletedThisWeek: len(doneForProgram),
		TargetDaysPerWeek: best.DaysPerWeek,
		Completions:       doneForProgram,
	}, nil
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
	return c, nil
}

func (s *workoutService) RemoveCompletion(ctx context.Context, userID, completionID uuid.UUID) error {
	return s.workoutRepo.DeleteCompletionOwned(ctx, userID, completionID)
}

func (s *workoutService) CreateProgram(ctx context.Context, p *domain.WorkoutProgram) error {
	now := time.Now().UTC()
	p.ID = domain.SanitizeText(p.ID)
	p.Name = domain.SanitizeText(p.Name)
	p.Summary = domain.SanitizeText(p.Summary)
	p.CreatedAt = now
	p.UpdatedAt = now
	return s.workoutRepo.CreateProgram(ctx, p)
}

func (s *workoutService) UpdateProgram(ctx context.Context, p *domain.WorkoutProgram) error {
	p.Name = domain.SanitizeText(p.Name)
	p.Summary = domain.SanitizeText(p.Summary)
	return s.workoutRepo.UpdateProgram(ctx, p)
}

func (s *workoutService) DeleteProgram(ctx context.Context, id string) error {
	return s.workoutRepo.DeleteProgram(ctx, id)
}

// DashboardService aggregates daily nutrition totals, 7-day trend, and Closed-Loop Daily Insight.
type DashboardService interface {
	GetSummary(ctx context.Context, userID uuid.UUID, dateISO string) (*domain.DashboardSummary, error)
}

type dashboardService struct {
	profileRepo   repository.ProfileRepository
	mealRepo      repository.MealRepository
	workoutRepo   repository.WorkoutRepository
	scorer        domain.WorkoutScorer
	insightEngine domain.DailyInsightEngine
}

// NewDashboardService creates a DashboardService.
func NewDashboardService(
	profileRepo repository.ProfileRepository,
	mealRepo repository.MealRepository,
	workoutRepo repository.WorkoutRepository,
	scorer domain.WorkoutScorer,
	insightEngine domain.DailyInsightEngine,
) DashboardService {
	if scorer == nil {
		scorer = domain.NewRuleBasedWorkoutScorer()
	}
	if insightEngine == nil {
		insightEngine = domain.NewClosedLoopInsightEngine()
	}
	return &dashboardService{
		profileRepo:   profileRepo,
		mealRepo:      mealRepo,
		workoutRepo:   workoutRepo,
		scorer:        scorer,
		insightEngine: insightEngine,
	}
}

func (s *dashboardService) GetSummary(ctx context.Context, userID uuid.UUID, dateISO string) (*domain.DashboardSummary, error) {
	refDate, err := time.Parse("2006-01-02", dateISO)
	if err != nil {
		refDate = time.Now().UTC()
		dateISO = refDate.Format("2006-01-02")
	}

	profile, err := s.profileRepo.GetByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	startDate := refDate.AddDate(0, 0, -6).Format("2006-01-02")
	meals, err := s.mealRepo.ListByDateRange(ctx, userID, startDate, dateISO)
	if err != nil {
		return nil, err
	}

	dailyCalories := make(map[string]int, 7)
	var consumedCal int
	var consumedP, consumedC, consumedF float64
	for _, m := range meals {
		dailyCalories[m.LoggedDate] += m.TotalCalories
		if m.LoggedDate == dateISO {
			consumedCal += m.TotalCalories
			consumedP += m.TotalProteinG
			consumedC += m.TotalCarbsG
			consumedF += m.TotalFatG
		}
	}

	trend := make([]domain.DailyTrendPoint, 7)
	for i := 0; i < 7; i++ {
		d := refDate.AddDate(0, 0, -(6 - i))
		iso := d.Format("2006-01-02")
		trend[i] = domain.DailyTrendPoint{
			Date:     iso,
			Label:    d.Format("Mon"),
			Calories: dailyCalories[iso],
		}
	}

	trainingCtx := domain.TrainingContext{IsTrainingDay: false, SessionTitle: "Active Recovery"}
	if programs, pErr := s.workoutRepo.ListActivePrograms(ctx); pErr == nil {
		if best, ok := s.scorer.SelectBest(*profile, programs); ok {
			trainingCtx.ProgramName = best.Name
			wd := int(refDate.Weekday())
			if wd == 0 {
				wd = 7
			}
			if wd <= best.DaysPerWeek {
				trainingCtx.IsTrainingDay = true
				trainingCtx.SessionTitle = fmtSessionTitle(best.WorkoutProgram, wd)
				if comps, cErr := s.workoutRepo.ListCompletions(ctx, userID, WeekStartISO(refDate)); cErr == nil {
					for _, c := range comps {
						if c.ProgramID == best.ID && c.SessionDayIndex == wd {
							trainingCtx.CompletedToday = true
							break
						}
					}
				}
			}
		}
	}

	foods, _ := s.workoutRepo.ListFoodReferences(ctx)
	remainingCal := profile.TargetCalories - consumedCal
	remainingP := float64(profile.TargetProteinG) - consumedP
	insight := s.insightEngine.Generate(*profile, trainingCtx, remainingCal, remainingP, foods)

	return &domain.DashboardSummary{
		Date:              dateISO,
		TargetCalories:    profile.TargetCalories,
		ConsumedCalories:  consumedCal,
		RemainingCalories: remainingCal,
		TargetProteinG:    profile.TargetProteinG,
		ConsumedProteinG:  math.Round(consumedP*10) / 10,
		TargetCarbsG:      profile.TargetCarbsG,
		ConsumedCarbsG:    math.Round(consumedC*10) / 10,
		TargetFatG:        profile.TargetFatG,
		ConsumedFatG:      math.Round(consumedF*10) / 10,
		SevenDayTrend:     trend,
		TrainingContext:   trainingCtx,
		DailyInsight:      insight,
	}, nil
}

func fmtSessionTitle(p domain.WorkoutProgram, dayIdx int) string {
	for _, s := range p.Sessions {
		if s.DayIndex == dayIdx && s.SessionTitle != "" {
			return s.SessionTitle
		}
	}
	return "Session Day"
}
