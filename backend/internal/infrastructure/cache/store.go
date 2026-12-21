package cache

import (
	"context"
	"time"

	"github.com/redis/go-redis/v9"
)

// RedisStore implements Redis-backed caching and rate limiting (fails open cleanly on outages).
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
	// ExpireNX aligns Redis with fixed-window counters by setting TTL only on the initial key creation.
	pipe.ExpireNX(ctx, key, ttl)
	if _, err := pipe.Exec(ctx); err != nil {
		return 1
	}
	return incr.Val()
}
