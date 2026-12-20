package cache

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

// NewRedisClient constructs a Redis client with explicit connection and command timeouts.
func NewRedisClient(addr, password string, db int) *redis.Client {
	return redis.NewClient(&redis.Options{
		Addr:         addr,
		Password:     password,
		DB:           db,
		DialTimeout:  2 * time.Second,
		ReadTimeout:  2 * time.Second,
		WriteTimeout: 2 * time.Second,
	})
}

// Pinger adapts *redis.Client to domain.HealthChecker.
type Pinger struct {
	client *redis.Client
}

// NewPinger creates a Redis readiness checker.
func NewPinger(client *redis.Client) *Pinger {
	return &Pinger{client: client}
}

// Check sends a PING command using the caller context.
func (p *Pinger) Check(ctx context.Context) error {
	if p == nil || p.client == nil {
		return fmt.Errorf("redis client is nil")
	}
	if err := p.client.Ping(ctx).Err(); err != nil {
		return fmt.Errorf("ping redis: %w", err)
	}
	return nil
}
