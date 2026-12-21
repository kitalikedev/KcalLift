package service

import (
	"context"
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

const (
	CacheHit  = "HIT"
	CacheMiss = "MISS"

	dashboardScopePrefix = "dashboard:"
	workoutScopePrefix   = "workout:"
)

// CacheInvalidator removes cached entries matching a prefix after mutating transactions.
type CacheInvalidator interface {
	DeleteByPrefix(ctx context.Context, prefix string)
}

// CacheReadWriter provides read/write cache operations without invalidation privileges.
type CacheReadWriter interface {
	Get(ctx context.Context, key string) (string, bool)
	Set(ctx context.Context, key, value string, ttl time.Duration)
}

// CacheStore combines read/write and prefix invalidation for services owning both.
type CacheStore interface {
	CacheReadWriter
	CacheInvalidator
}

func dashboardCachePrefix(userID string) string {
	return dashboardScopePrefix + userID + ":"
}

func workoutRecUserPrefix(userID string) string {
	return workoutScopePrefix + "rec:" + userID + ":"
}

func cacheGetJSON[T any](ctx context.Context, store CacheReadWriter, key string) (*T, bool) {
	if store == nil {
		return nil, false
	}
	raw, ok := store.Get(ctx, key)
	if !ok {
		return nil, false
	}
	var out T
	if err := json.Unmarshal([]byte(raw), &out); err != nil {
		return nil, false
	}
	return &out, true
}

func cacheSetJSON(ctx context.Context, store CacheReadWriter, key string, value any, ttl time.Duration) {
	if store == nil {
		return
	}
	raw, err := json.Marshal(value)
	if err != nil {
		return
	}
	store.Set(ctx, key, string(raw), ttl)
}

func invalidatePrefix(ctx context.Context, inv CacheInvalidator, prefix string) {
	if inv == nil {
		return
	}
	inv.DeleteByPrefix(ctx, prefix)
}

func invalidateUserCaches(ctx context.Context, inv CacheInvalidator, userID uuid.UUID) {
	id := userID.String()
	invalidatePrefix(ctx, inv, dashboardCachePrefix(id))
	invalidatePrefix(ctx, inv, workoutRecUserPrefix(id))
}

func invalidateWorkoutCaches(ctx context.Context, inv CacheInvalidator) {
	invalidatePrefix(ctx, inv, workoutScopePrefix)
	invalidatePrefix(ctx, inv, dashboardScopePrefix)
}
