package cache

import (
	"context"
	"testing"
	"time"
)

func TestRedisStoreNilSafetyAndMemoryStore(t *testing.T) {
	ctx := context.Background()
	var nilStore *RedisStore
	if _, ok := nilStore.Get(ctx, "k"); ok {
		t.Fatalf("expected miss from nil RedisStore")
	}
	nilStore.Set(ctx, "k", "v", time.Minute)
	nilStore.DeleteByPrefix(ctx, "k")
	if n := nilStore.IncrWithTTL(ctx, "k", time.Minute); n != 1 {
		t.Fatalf("expected fail-open count 1 from nil RedisStore, got %d", n)
	}

	mem := NewMemoryStore()
	mem.Set(ctx, "a:1", "one", 10*time.Millisecond)
	if v, ok := mem.Get(ctx, "a:1"); !ok || v != "one" {
		t.Fatalf("expected hit, got %q (%v)", v, ok)
	}
	time.Sleep(20 * time.Millisecond)
	if _, ok := mem.Get(ctx, "a:1"); ok {
		t.Fatalf("expected entry expired")
	}
	if n := mem.IncrWithTTL(ctx, "rl:1", time.Minute); n != 1 {
		t.Fatalf("expected 1, got %d", n)
	}
	if n := mem.IncrWithTTL(ctx, "rl:1", time.Minute); n != 2 {
		t.Fatalf("expected 2, got %d", n)
	}
}
