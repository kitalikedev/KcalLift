package handler

import (
	"log/slog"
	"net/http"
	"net/http/pprof"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/docs"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/cache"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/observability"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

const scalarDocsHTML = `<!doctype html>
<html>
  <head>
    <title>KcalLift API Reference</title>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script id="api-reference" data-url="/docs/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`

// RouterDeps holds all injected dependencies required by HTTP route registration.
type RouterDeps struct {
	Logger         *slog.Logger
	AllowedOrigins []string
	HealthHandler  *HealthHandler
	AuthHandler    *AuthHandler
	ProfileHandler   *ProfileHandler
	MealHandler      *MealHandler
	WorkoutHandler   *WorkoutHandler
	DashboardHandler *DashboardHandler
	AIHandler        *AIHandler
	TokenManager   *service.TokenManager
	CacheStore     cache.Store
	Metrics        *observability.Metrics
	EnablePprof    bool
}

// NewRouter builds a Gin engine wired with observability, security, and API routes.
func NewRouter(deps RouterDeps) *gin.Engine {
	router := gin.New()
	router.HandleMethodNotAllowed = true

	router.Use(
		middleware.RequestID(),
		middleware.SecurityHeaders(),
		middleware.CORS(deps.AllowedOrigins),
		middleware.StructuredLogger(deps.Logger, deps.Metrics),
		middleware.Recovery(deps.Logger),
	)

	router.NoRoute(func(c *gin.Context) {
		response.Error(c, http.StatusNotFound, "NOT_FOUND", "The requested endpoint does not exist.", nil)
	})
	router.NoMethod(func(c *gin.Context) {
		response.Error(c, http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED", "HTTP method is not allowed for this endpoint.", nil)
	})

	router.GET("/health", deps.HealthHandler.Check)
	router.GET("/metrics", func(c *gin.Context) {
		m := deps.Metrics
		if m == nil {
			m = observability.NewMetrics()
		}
		c.Data(http.StatusOK, "text/plain; version=0.0.4; charset=utf-8", []byte(m.PrometheusText()))
	})
	if deps.EnablePprof {
		dbg := router.Group("/debug/pprof")
		if deps.TokenManager != nil {
			dbg.Use(middleware.RequireAuth(deps.TokenManager), middleware.RequireScopes(domain.ScopeAdmin))
		}
		dbg.GET("/", gin.WrapF(pprof.Index))
		dbg.GET("/cmdline", gin.WrapF(pprof.Cmdline))
		dbg.GET("/profile", gin.WrapF(pprof.Profile))
		dbg.GET("/symbol", gin.WrapF(pprof.Symbol))
		dbg.GET("/trace", gin.WrapF(pprof.Trace))
	}
	router.GET("/docs/openapi.json", func(c *gin.Context) {
		c.Data(http.StatusOK, "application/json; charset=utf-8", docs.OpenAPIJSON)
	})
	router.GET("/docs", func(c *gin.Context) {
		c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(scalarDocsHTML))
	})

	api := router.Group("/api/v1")
	api.Use(middleware.CSRFDoubleSubmit(), middleware.ETag())

	if deps.AuthHandler != nil {
		auth := api.Group("/auth")
		auth.Use(middleware.RateLimit(deps.CacheStore, "auth", 30, time.Minute))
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
		}

		if deps.DashboardHandler != nil {
			authed.GET("/dashboard/summary", middleware.RequireScopes(domain.ScopeReadMeals), deps.DashboardHandler.Summary)
		}

		if deps.WorkoutHandler != nil {
			authed.GET("/workouts/exercises", middleware.RequireScopes(domain.ScopeReadWorkouts), deps.WorkoutHandler.ListExercises)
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
			authed.POST(
				"/ai/analyze-meal",
				middleware.RequireScopes(domain.ScopeAIAnalyze),
				middleware.RateLimit(deps.CacheStore, "ai", 10, time.Minute),
				deps.AIHandler.AnalyzeMeal,
			)
		}
	}

	return router
}
