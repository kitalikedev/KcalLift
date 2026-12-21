package service

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

// FoodReferenceReader provides read-only access to seeded nutrition catalog entries.
type FoodReferenceReader interface {
	ListFoodReferences(ctx context.Context) ([]domain.FoodReference, error)
}

// ProfileReader reads user nutrition targets without exposing mutation methods.
type ProfileReader interface {
	GetByUserID(ctx context.Context, userID uuid.UUID) (*domain.Profile, error)
}

// DashboardMealReader queries recent meals for 7-day trend and daily totals.
type DashboardMealReader interface {
	ListByDateRange(ctx context.Context, userID uuid.UUID, fromDate, toDate string) ([]domain.MealLog, error)
}

// DashboardWorkoutReader reads active splits and weekly completions for Closed-Loop Sync.
type DashboardWorkoutReader interface {
	ListActivePrograms(ctx context.Context) ([]domain.WorkoutProgram, error)
	ListCompletions(ctx context.Context, userID uuid.UUID, weekStart string) ([]domain.WorkoutCompletion, error)
}

// DashboardService aggregates daily nutrition totals, 7-day trend, and Closed-Loop Daily Insight.
type DashboardService interface {
	GetSummary(ctx context.Context, userID uuid.UUID, dateISO string) (*domain.DashboardSummary, string, error)
}

type dashboardService struct {
	profileRepo   ProfileReader
	mealRepo      DashboardMealReader
	workoutRepo   DashboardWorkoutReader
	foodRefRepo   FoodReferenceReader
	scorer        domain.WorkoutScorer
	insightEngine domain.DailyInsightEngine
	cache         CacheReadWriter
}

// NewDashboardService creates a DashboardService with narrow read-only repository dependencies.
func NewDashboardService(
	profileRepo ProfileReader,
	mealRepo DashboardMealReader,
	workoutRepo DashboardWorkoutReader,
	foodRefRepo FoodReferenceReader,
	scorer domain.WorkoutScorer,
	insightEngine domain.DailyInsightEngine,
	cacheStore CacheReadWriter,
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
		foodRefRepo:   foodRefRepo,
		scorer:        scorer,
		insightEngine: insightEngine,
		cache:         cacheStore,
	}
}

func (s *dashboardService) GetSummary(ctx context.Context, userID uuid.UUID, dateISO string) (*domain.DashboardSummary, string, error) {
	refDate, err := time.Parse("2006-01-02", dateISO)
	if err != nil {
		refDate = time.Now().UTC()
		dateISO = refDate.Format("2006-01-02")
	}

	cacheKey := dashboardCachePrefix(userID.String()) + dateISO
	if cached, ok := cacheGetJSON[domain.DashboardSummary](ctx, s.cache, cacheKey); ok {
		return cached, CacheHit, nil
	}

	profile, err := s.profileRepo.GetByUserID(ctx, userID)
	if err != nil {
		return nil, CacheMiss, err
	}

	startDate := refDate.AddDate(0, 0, -6).Format("2006-01-02")
	meals, err := s.mealRepo.ListByDateRange(ctx, userID, startDate, dateISO)
	if err != nil {
		return nil, CacheMiss, err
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

	trainingCtx := s.resolveTrainingContext(ctx, userID, *profile, refDate)

	var foods []domain.FoodReference
	if s.foodRefRepo != nil {
		foods, _ = s.foodRefRepo.ListFoodReferences(ctx)
	}
	remainingCal := profile.TargetCalories - consumedCal
	remainingP := float64(profile.TargetProteinG) - consumedP
	insight := s.insightEngine.Generate(trainingCtx, remainingCal, remainingP, foods)

	summary := &domain.DashboardSummary{
		Date:              dateISO,
		TargetCalories:    profile.TargetCalories,
		ConsumedCalories:  consumedCal,
		RemainingCalories: remainingCal,
		TargetProteinG:    profile.TargetProteinG,
		ConsumedProteinG:  domain.Round1(consumedP),
		TargetCarbsG:      profile.TargetCarbsG,
		ConsumedCarbsG:    domain.Round1(consumedC),
		TargetFatG:        profile.TargetFatG,
		ConsumedFatG:      domain.Round1(consumedF),
		SevenDayTrend:     trend,
		TrainingContext:   trainingCtx,
		DailyInsight:      insight,
	}
	cacheSetJSON(ctx, s.cache, cacheKey, summary, 5*time.Minute)
	return summary, CacheMiss, nil
}

func (s *dashboardService) resolveTrainingContext(ctx context.Context, userID uuid.UUID, profile domain.Profile, refDate time.Time) domain.TrainingContext {
	trainingCtx := domain.TrainingContext{IsTrainingDay: false, SessionTitle: "Active Recovery"}
	if s.workoutRepo == nil {
		return trainingCtx
	}
	programs, err := s.workoutRepo.ListActivePrograms(ctx)
	if err != nil {
		return trainingCtx
	}
	best, ok := s.scorer.SelectBest(profile, programs)
	if !ok {
		return trainingCtx
	}
	trainingCtx.ProgramName = best.Name
	wd := isoWeekday(refDate)
	if wd > best.DaysPerWeek {
		return trainingCtx
	}
	trainingCtx.IsTrainingDay = true
	trainingCtx.SessionTitle = fmtSessionTitle(best.WorkoutProgram, wd)
	comps, err := s.workoutRepo.ListCompletions(ctx, userID, WeekStartISO(refDate))
	if err != nil {
		return trainingCtx
	}
	for _, c := range comps {
		if c.ProgramID == best.ID && c.SessionDayIndex == wd {
			trainingCtx.CompletedToday = true
			break
		}
	}
	return trainingCtx
}

func fmtSessionTitle(p domain.WorkoutProgram, dayIdx int) string {
	for _, s := range p.Sessions {
		if s.DayIndex == dayIdx && s.SessionTitle != "" {
			return s.SessionTitle
		}
	}
	return "Session Day"
}
