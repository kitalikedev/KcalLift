package handler

import (
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// RouterDeps holds all injected dependencies required by HTTP route registration.
type RouterDeps struct {
	Logger         *slog.Logger
	AllowedOrigins []string
	HealthHandler  *HealthHandler
	AuthHandler    *AuthHandler
	ProfileHandler *ProfileHandler
	MealHandler    *MealHandler
	WorkoutHandler *WorkoutHandler
	AIHandler      *AIHandler
	TokenManager   *service.TokenManager
}

// NewRouter builds a Gin engine wired with observability, security, and API routes.
func NewRouter(deps RouterDeps) *gin.Engine {
	router := gin.New()
	router.HandleMethodNotAllowed = true

	router.Use(
		middleware.RequestID(),
		middleware.SecurityHeaders(),
		middleware.CORS(deps.AllowedOrigins),
		middleware.StructuredLogger(deps.Logger),
		middleware.Recovery(deps.Logger),
	)

	router.NoRoute(func(c *gin.Context) {
		response.Error(c, http.StatusNotFound, "NOT_FOUND", "The requested endpoint does not exist.", nil)
	})
	router.NoMethod(func(c *gin.Context) {
		response.Error(c, http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED", "HTTP method is not allowed for this endpoint.", nil)
	})

	router.GET("/health", deps.HealthHandler.Check)

	api := router.Group("/api/v1")
	api.Use(middleware.CSRFDoubleSubmit())

	if deps.AuthHandler != nil {
		auth := api.Group("/auth")
		auth.GET("/csrf", deps.AuthHandler.CSRFToken)
		auth.POST("/register", deps.AuthHandler.Register)
		auth.POST("/login", deps.AuthHandler.Login)
		auth.POST("/refresh", deps.AuthHandler.Refresh)
		if deps.TokenManager != nil {
			auth.POST("/logout", middleware.RequireAuth(deps.TokenManager), deps.AuthHandler.Logout)
		}
	}

	if deps.TokenManager != nil {
		authed := api.Group("")
		authed.Use(middleware.RequireAuth(deps.TokenManager))

		if deps.ProfileHandler != nil {
			authed.GET("/profile", middleware.RequireScopes(domain.ScopeReadProfile), deps.ProfileHandler.Get)
			authed.PUT("/profile", middleware.RequireScopes(domain.ScopeWriteProfile), deps.ProfileHandler.Update)
			authed.GET("/weights", middleware.RequireScopes(domain.ScopeReadProfile), deps.ProfileHandler.ListWeights)
			authed.POST("/weights", middleware.RequireScopes(domain.ScopeWriteProfile), deps.ProfileHandler.LogWeight)
		}

		if deps.MealHandler != nil {
			authed.GET("/meals", middleware.RequireScopes(domain.ScopeReadMeals), deps.MealHandler.List)
			authed.POST("/meals", middleware.RequireScopes(domain.ScopeWriteMeals), deps.MealHandler.Create)
			authed.PUT("/meals/:id", middleware.RequireScopes(domain.ScopeWriteMeals), deps.MealHandler.Update)
			authed.DELETE("/meals/:id", middleware.RequireScopes(domain.ScopeWriteMeals), deps.MealHandler.Delete)
			authed.GET("/workouts/exercises", middleware.RequireScopes(domain.ScopeReadWorkouts), deps.MealHandler.ListExercises)
		}

		if deps.WorkoutHandler != nil {
			authed.GET("/dashboard/summary", middleware.RequireScopes(domain.ScopeReadMeals), deps.WorkoutHandler.DashboardSummary)
			authed.GET("/workouts/recommendations", middleware.RequireScopes(domain.ScopeReadWorkouts), deps.WorkoutHandler.GetRecommendation)
			authed.GET("/workouts/completions", middleware.RequireScopes(domain.ScopeReadWorkouts), deps.WorkoutHandler.ListCompletions)
			authed.POST("/workouts/completions", middleware.RequireScopes(domain.ScopeWriteWorkouts), deps.WorkoutHandler.MarkComplete)
			authed.DELETE("/workouts/completions/:id", middleware.RequireScopes(domain.ScopeWriteWorkouts), deps.WorkoutHandler.DeleteCompletion)

			adminWorkouts := authed.Group("/workouts/programs")
			adminWorkouts.Use(middleware.RequireScopes(domain.ScopeAdmin))
			adminWorkouts.POST("", deps.WorkoutHandler.CreateProgram)
			adminWorkouts.PUT("/:id", deps.WorkoutHandler.UpdateProgram)
			adminWorkouts.DELETE("/:id", deps.WorkoutHandler.DeleteProgram)
		}

		if deps.AIHandler != nil {
			authed.POST("/ai/analyze-meal", middleware.RequireScopes(domain.ScopeAIAnalyze), deps.AIHandler.AnalyzeMeal)
		}
	}

	return router
}
