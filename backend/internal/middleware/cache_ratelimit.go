package middleware

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/kitalikedev/kcallift/backend/internal/handler/response"
)

// RateLimitCounter abstracts atomic fixed-window increment operations for rate limiting.
type RateLimitCounter interface {
	IncrWithTTL(ctx context.Context, key string, ttl time.Duration) int64
}

type bufferingWriter struct {
	gin.ResponseWriter
	buf *bytes.Buffer
}

func (w bufferingWriter) Write(p []byte) (int, error) {
	return w.buf.Write(p)
}

func (w bufferingWriter) WriteString(s string) (int, error) {
	return w.buf.WriteString(s)
}

// ETag adds a deterministic SHA-256 ETag header on 200 GET responses and serves 304 Not Modified on match.
func ETag() gin.HandlerFunc {
	return func(c *gin.Context) {
		if c.Request.Method != http.MethodGet {
			c.Next()
			return
		}
		buf := &bytes.Buffer{}
		orig := c.Writer
		c.Writer = bufferingWriter{ResponseWriter: orig, buf: buf}
		c.Next()

		status := c.Writer.Status()
		c.Writer = orig
		body := buf.Bytes()

		if status == http.StatusOK && len(body) > 0 && strings.Contains(c.Writer.Header().Get("Content-Type"), "application/json") {
			sum := sha256.Sum256(body)
			etag := fmt.Sprintf(`"%s"`, hex.EncodeToString(sum[:12]))
			c.Header("ETag", etag)
			if strings.TrimSpace(c.GetHeader("If-None-Match")) == etag {
				c.Status(http.StatusNotModified)
				return
			}
		}
		if len(body) > 0 {
			_, _ = orig.Write(body)
		}
	}
}

// RateLimit applies a fixed-window request limit backed by Redis (or in-memory fallback).
func RateLimit(store RateLimitCounter, bucket string, limit int64, window time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		if store == nil || limit <= 0 {
			c.Next()
			return
		}
		actor := c.ClientIP()
		if claims, ok := AuthClaims(c); ok {
			actor = claims.UserID.String()
		}
		key := fmt.Sprintf("rl:%s:%s", bucket, actor)
		count := store.IncrWithTTL(c.Request.Context(), key, window)
		remaining := limit - count
		if remaining < 0 {
			remaining = 0
		}
		c.Header("X-RateLimit-Limit", strconv.FormatInt(limit, 10))
		c.Header("X-RateLimit-Remaining", strconv.FormatInt(remaining, 10))
		if count > limit {
			response.Error(c, http.StatusTooManyRequests, "RATE_LIMITED", "Too many requests. Please wait before trying again.", nil)
			c.Abort()
			return
		}
		c.Next()
	}
}
