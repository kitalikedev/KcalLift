package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/service"
)

// HealthHandler serves infrastructure readiness probes.
type HealthHandler struct {
	healthService service.HealthService
}

// NewHealthHandler creates a HealthHandler backed by HealthService.
func NewHealthHandler(healthService service.HealthService) *HealthHandler {
	return &HealthHandler{healthService: healthService}
}

// Check handles GET /health and returns 200 when healthy or 503 when degraded.
func (h *HealthHandler) Check(c *gin.Context) {
	status := h.healthService.Check(c.Request.Context())
	if status.Status != "ok" {
		response.DataWithError(
			c,
			http.StatusServiceUnavailable,
			status,
			"SERVICE_DEGRADED",
			"One or more backend dependencies are unavailable.",
		)
		return
	}
	response.OK(c, http.StatusOK, status)
}
