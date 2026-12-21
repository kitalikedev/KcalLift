package service

import (
	"context"
	"encoding/json"
	"time"
)

const (
	CacheHit  = "HIT"
	CacheMiss = "MISS"
)

// CacheInvalidator removes cached entries matching a prefix after mutating transactions.
type CacheInvalidator interface {
	DeleteByPrefix(ctx context.Context, prefix string)
}

// CacheStore reads, writes, and invalidates cached payloads at the service boundary.
type CacheStore interface {
	Get(ctx context.Context, key string) (string, bool)
	Set(ctx context.Context, key, value string, ttl time.Duration)
	CacheInvalidator
}

func dashboardCachePrefix(userID string) string {
	return "dashboard:" + userID + ":"
}

func workoutRecUserPrefix(userID string) string {
	return "workout:rec:" + userID + ":"
}

func cacheGetJSON[T any](ctx context.Context, store CacheStore, key string) (*T, bool) {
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

func cacheSetJSON(ctx context.Context, store CacheStore, key string, value any, ttl time.Duration) {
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
