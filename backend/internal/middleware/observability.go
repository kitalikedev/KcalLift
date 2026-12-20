package middleware

import (
	"log/slog"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/observability"
)

const requestIDHeader = "X-Request-ID"

// RequestID propagates a safe incoming request ID or generates a new UUID.
func RequestID() gin.HandlerFunc {
	return func(c *gin.Context) {
		id := strings.TrimSpace(c.GetHeader(requestIDHeader))
		if !isSafeRequestID(id) {
			id = uuid.NewString()
		}
		c.Set(response.RequestIDContextKey, id)
		c.Header(requestIDHeader, id)
		c.Next()
	}
}

func isSafeRequestID(id string) bool {
	if id == "" || len(id) > 64 {
		return false
	}
	for _, r := range id {
		isAlphaNum := (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9')
		if !isAlphaNum && r != '-' && r != '_' {
			return false
		}
	}
	return true
}

// StructuredLogger emits one JSON log line per request without secrets or PII.
func StructuredLogger(logger *slog.Logger, metrics ...*observability.Metrics) gin.HandlerFunc {
	var m *observability.Metrics
	if len(metrics) > 0 {
		m = metrics[0]
	}
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()

		route := c.FullPath()
		if route == "" {
			route = c.Request.URL.Path
		}
		status := c.Writer.Status()
		latencyMS := time.Since(start).Milliseconds()
		m.ObserveHTTP(status, latencyMS)

		attrs := []any{
			"request_id", response.RequestID(c),
			"method", c.Request.Method,
			"path", route,
			"status", status,
			"latency_ms", latencyMS,
			"client_ip", c.ClientIP(),
		}

		if status >= http.StatusInternalServerError {
			logger.Error("http_request", attrs...)
		} else if status >= http.StatusBadRequest {
			logger.Warn("http_request", attrs...)
		} else {
			logger.Info("http_request", attrs...)
		}
	}
}

// Recovery converts panics into a standardized 500 JSON envelope and logs the failure.
func Recovery(logger *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if rec := recover(); rec != nil {
				logger.Error(
					"panic_recovered",
					"request_id", response.RequestID(c),
					"method", c.Request.Method,
					"path", c.Request.URL.Path,
					"panic", rec,
				)
				response.Error(
					c,
					http.StatusInternalServerError,
					"INTERNAL_ERROR",
					"An unexpected server error occurred.",
					nil,
				)
				c.Abort()
			}
		}()
		c.Next()
	}
}

// SecurityHeaders adds baseline defensive HTTP headers to every response.
func SecurityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Header("X-Content-Type-Options", "nosniff")
		c.Header("X-Frame-Options", "DENY")
		c.Header("Referrer-Policy", "strict-origin-when-cross-origin")
		c.Next()
	}
}

// CORS enforces a strict origin allowlist and handles preflight OPTIONS requests.
func CORS(allowedOrigins []string) gin.HandlerFunc {
	return func(c *gin.Context) {
		origin := c.GetHeader("Origin")
		if origin != "" && slices.Contains(allowedOrigins, origin) {
			c.Header("Access-Control-Allow-Origin", origin)
			c.Header("Vary", "Origin")
			c.Header("Access-Control-Allow-Credentials", "true")
			c.Header("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Request-ID, X-CSRF-Token")
			c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		}
		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}
		c.Next()
	}
}
