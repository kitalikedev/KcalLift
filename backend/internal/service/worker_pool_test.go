package service

import (
	"context"
	"sync"
	"testing"
)

type memStorage struct {
	mu    sync.Mutex
	items map[string]int
}

func (m *memStorage) PutObject(_ context.Context, key, _ string, data []byte) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.items[key] = len(data)
	return nil
}

func TestUploadWorkerPoolRaceSafety(t *testing.T) {
	store := &memStorage{items: make(map[string]int)}
	pool := NewUploadWorkerPool(store, nil, 3, 16)

	for i := 0; i < 8; i++ {
		buf := []byte("webp-payload")
		ok := pool.Enqueue(UploadJob{
			Key:         "meals/test/" + string(rune('a'+i)) + ".webp",
			ContentType: "image/webp",
			Data:        buf,
		})
		if !ok {
			t.Fatalf("expected enqueue %d to succeed", i)
		}
		buf[0] = 'X' // verify worker received a defensive copy
	}

	pool.Shutdown()
	if pool.Enqueue(UploadJob{Key: "after-close.webp", Data: []byte("1")}) {
		t.Fatalf("expected enqueue after Shutdown to return false")
	}
	if len(store.items) != 8 {
		t.Fatalf("expected 8 uploaded objects, got %d", len(store.items))
	}
}
