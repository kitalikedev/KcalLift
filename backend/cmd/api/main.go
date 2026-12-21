package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/config"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/ai"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/cache"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/database"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/observability"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/storage"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

const serviceName = "kcallift-api"

func main() {
	cfg, err := config.Load()
	if err != nil {
		bootstrapLogger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
		bootstrapLogger.Error("config_load_failed", "error", err)
		os.Exit(1)
	}

	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: cfg.SlogLevel(),
	}))
	slog.SetDefault(logger)

	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	metrics := observability.NewMetrics()
	alerter := observability.NewWebhookAlerter(cfg.AlertWebhookURL)
	slowQueryLogger := database.NewSlowQueryLogger(logger, cfg.SlowQueryThreshold, metrics, alerter)

	// Dependency Injection wiring
	checkers := make(map[string]domain.HealthChecker, 3)

	db, err := database.NewPostgres(cfg.DatabaseURL, cfg.SlowQueryThreshold, slowQueryLogger)
	if err != nil {
		logger.Warn("postgres_init_warning", "error", err)
	} else {
		sqlDB, dbErr := db.DB()
		if dbErr == nil {
			defer func() { _ = sqlDB.Close() }()
		}
	}
	checkers["postgres"] = database.NewPinger(db)

	redisClient := cache.NewRedisClient(cfg.RedisAddr, cfg.RedisPassword, cfg.RedisDB)
	defer func() { _ = redisClient.Close() }()
	cacheStore := cache.NewRedisStore(redisClient)
	checkers["redis"] = cache.NewPinger(redisClient)

	checkers["storage"] = storage.NewHealthChecker(cfg.S3Endpoint)

	healthRepo := repository.NewHealthRepository(checkers)
	healthService := service.NewHealthService(serviceName, cfg.AppVersion, cfg.HealthCheckTimeout, healthRepo)
	healthHandler := handler.NewHealthHandler(healthService)

	tokenManager := service.NewTokenManager(cfg.JWTSecret, cfg.JWTAccessTTL, cfg.JWTRefreshTTL)
	uploadPool := service.NewUploadWorkerPool(storage.NewLocalObjectStorage(cfg.UploadDir), logger, 2, 32)
	defer uploadPool.Shutdown()

	invalidateDashboard := func(userID string) {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		cacheStore.DeleteByPrefix(ctx, "dashboard:"+userID+":")
	}
	invalidateWorkouts := func() {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		cacheStore.DeleteByPrefix(ctx, "workout:")
	}

	var authHandler *handler.AuthHandler
	var profileHandler *handler.ProfileHandler
	var mealHandler *handler.MealHandler
	var workoutHandler *handler.WorkoutHandler
	var dashboardHandler *handler.DashboardHandler
	var aiHandler *handler.AIHandler
	if db != nil {
		authRepo := repository.NewAuthRepository(db)
		authService := service.NewAuthService(authRepo, tokenManager)
		authHandler = handler.NewAuthHandler(authService, cfg.AppEnv == "production")

		profileRepo := repository.NewProfileRepository(db)
		profileService := service.NewProfileService(profileRepo, domain.NewMifflinStJeorCalculator())
		profileHandler = handler.NewProfileHandler(profileService, invalidateDashboard)

		mealRepo := repository.NewMealRepository(db)
		mealService := service.NewMealService(mealRepo)
		mealHandler = handler.NewMealHandler(mealService, func(userID, _ string) {
			invalidateDashboard(userID)
		})

		exerciseRepo := repository.NewExerciseRepository(db)
		foodRefRepo := repository.NewFoodReferenceRepository(db)
		workoutRepo := repository.NewWorkoutRepository(db)
		scorer := domain.NewRuleBasedWorkoutScorer()
		insightEngine := domain.NewClosedLoopInsightEngine()
		workoutService := service.NewWorkoutService(workoutRepo, profileRepo, exerciseRepo, scorer)
		dashboardService := service.NewDashboardService(profileRepo, mealRepo, workoutRepo, foodRefRepo, scorer, insightEngine)
		dashboardHandler = handler.NewDashboardHandler(dashboardService)
		workoutHandler = handler.NewWorkoutHandler(workoutService, func(kind, userID string) {
			if kind == "dashboard" && userID != "" {
				invalidateDashboard(userID)
				return
			}
			invalidateWorkouts()
		})

		aiService := service.NewAIAnalysisService(ai.NewGeminiAnalyzer(cfg.GeminiAPIKey), foodRefRepo, uploadPool, cfg.GeminiTimeout)
		aiHandler = handler.NewAIHandler(aiService)
	}

	router := handler.NewRouter(handler.RouterDeps{
		Logger:           logger,
		AllowedOrigins:   cfg.CORSAllowedOrigins,
		HealthHandler:    healthHandler,
		AuthHandler:      authHandler,
		ProfileHandler:   profileHandler,
		MealHandler:      mealHandler,
		WorkoutHandler:   workoutHandler,
		DashboardHandler: dashboardHandler,
		AIHandler:        aiHandler,
		TokenManager:   tokenManager,
		CacheStore:     cacheStore,
		Metrics:        metrics,
		EnablePprof:    cfg.AppEnv != "production",
	})

	server := &http.Server{
		Addr:              fmt.Sprintf(":%d", cfg.Port),
		Handler:           router,
		ReadHeaderTimeout: cfg.ReadHeaderTimeout,
		ReadTimeout:       cfg.ReadTimeout,
		WriteTimeout:      cfg.WriteTimeout,
		IdleTimeout:       cfg.IdleTimeout,
	}

	go func() {
		logger.Info("server_starting", "service", serviceName, "version", cfg.AppVersion, "env", cfg.AppEnv, "port", cfg.Port)
		if serveErr := server.ListenAndServe(); serveErr != nil && !errors.Is(serveErr, http.ErrServerClosed) {
			logger.Error("server_failed", "error", serveErr)
			os.Exit(1)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	sig := <-stop
	logger.Info("server_shutdown_initiated", "signal", sig.String())

	ctx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()
	if err := server.Shutdown(ctx); err != nil {
		logger.Error("server_shutdown_error", "error", err)
		os.Exit(1)
	}
	time.Sleep(50 * time.Millisecond)
	logger.Info("server_stopped")
}
