package handler

import (
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/middleware"
)

// RouterDeps holds all injected dependencies required by HTTP route registration.
type RouterDeps struct {
	Logger         *slog.Logger
	AllowedOrigins []string
	HealthHandler  *HealthHandler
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

	// Reserved API v1 group for Sprint 3-4 routes (#11-#16).
	_ = router.Group("/api/v1")

	return router
}
