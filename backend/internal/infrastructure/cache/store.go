package cache

import (
	"context"
	"strings"
	"sync"
	"time"

	"github.com/redis/go-redis/v9"
)

// Store abstracts shared caching and atomic fixed-window rate counters.
type Store interface {
	Get(ctx context.Context, key string) (string, bool)
	Set(ctx context.Context, key, value string, ttl time.Duration)
	DeleteByPrefix(ctx context.Context, prefix string)
	IncrWithTTL(ctx context.Context, key string, ttl time.Duration) int64
}

// RedisStore implements Store backed by Redis 7 (fails open cleanly on outages).
type RedisStore struct {
	client *redis.Client
}

// NewRedisStore constructs a Redis-backed cache and rate-limit store.
func NewRedisStore(client *redis.Client) *RedisStore {
	return &RedisStore{client: client}
}

func (r *RedisStore) Get(ctx context.Context, key string) (string, bool) {
	if r == nil || r.client == nil {
		return "", false
	}
	val, err := r.client.Get(ctx, key).Result()
	if err != nil {
		return "", false
	}
	return val, true
}

func (r *RedisStore) Set(ctx context.Context, key, value string, ttl time.Duration) {
	if r == nil || r.client == nil {
		return
	}
	_ = r.client.Set(ctx, key, value, ttl).Err()
}

func (r *RedisStore) DeleteByPrefix(ctx context.Context, prefix string) {
	if r == nil || r.client == nil {
		return
	}
	var cursor uint64
	for {
		keys, next, err := r.client.Scan(ctx, cursor, prefix+"*", 100).Result()
		if err != nil {
			return
		}
		if len(keys) > 0 {
			_ = r.client.Del(ctx, keys...).Err()
		}
		cursor = next
		if cursor == 0 {
			return
		}
	}
}

func (r *RedisStore) IncrWithTTL(ctx context.Context, key string, ttl time.Duration) int64 {
	if r == nil || r.client == nil {
		return 1
	}
	pipe := r.client.Pipeline()
	incr := pipe.Incr(ctx, key)
	pipe.Expire(ctx, key, ttl)
	if _, err := pipe.Exec(ctx); err != nil {
		return 1
	}
	return incr.Val()
}

type memEntry struct {
	val       string
	count     int64
	expiresAt time.Time
}

// MemoryStore is a concurrency-safe in-memory Store for unit tests and local fallback.
type MemoryStore struct {
	mu      sync.Mutex
	entries map[string]memEntry
}

// NewMemoryStore initializes an empty MemoryStore.
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{entries: make(map[string]memEntry)}
}

func (m *MemoryStore) Get(_ context.Context, key string) (string, bool) {
	m.mu.Lock()
	defer m.mu.Unlock()
	e, ok := m.entries[key]
	if !ok || time.Now().After(e.expiresAt) {
		delete(m.entries, key)
		return "", false
	}
	return e.val, true
}

func (m *MemoryStore) Set(_ context.Context, key, value string, ttl time.Duration) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.entries[key] = memEntry{val: value, expiresAt: time.Now().Add(ttl)}
}

func (m *MemoryStore) DeleteByPrefix(_ context.Context, prefix string) {
	m.mu.Lock()
	defer m.mu.Unlock()
	for k := range m.entries {
		if strings.HasPrefix(k, prefix) {
			delete(m.entries, k)
		}
	}
}

func (m *MemoryStore) IncrWithTTL(_ context.Context, key string, ttl time.Duration) int64 {
	m.mu.Lock()
	defer m.mu.Unlock()
	now := time.Now()
	e, ok := m.entries[key]
	if !ok || now.After(e.expiresAt) {
		e = memEntry{count: 1, expiresAt: now.Add(ttl)}
	} else {
		e.count++
	}
	m.entries[key] = e
	return e.count
}
