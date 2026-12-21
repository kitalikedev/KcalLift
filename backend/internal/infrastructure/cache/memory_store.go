package cache

import (
	"context"
	"strings"
	"sync"
	"time"
)

type memEntry struct {
	val       string
	count     int64
	expiresAt time.Time
}

// MemoryStore is a concurrency-safe in-memory cache store used in automated tests.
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
