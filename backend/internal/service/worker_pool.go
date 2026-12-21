package service

import (
	"context"
	"log/slog"
	"sync"
	"time"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

// UploadJob is a plain copied value struct passed safely into worker goroutines (never *gin.Context).
type UploadJob struct {
	Key         string
	ContentType string
	Data        []byte
}

// UploadWorkerPool processes image uploads asynchronously with bounded concurrency.
type UploadWorkerPool struct {
	storage domain.ObjectStorage
	logger  *slog.Logger
	jobs    chan UploadJob
	wg      sync.WaitGroup
	mu      sync.Mutex
	closed  bool
}

// NewUploadWorkerPool starts a fixed number of background workers reading from a bounded queue.
func NewUploadWorkerPool(storage domain.ObjectStorage, logger *slog.Logger, workers, queueSize int) *UploadWorkerPool {
	if workers <= 0 {
		workers = 2
	}
	if queueSize <= 0 {
		queueSize = 32
	}
	pool := &UploadWorkerPool{
		storage: storage,
		logger:  logger,
		jobs:    make(chan UploadJob, queueSize),
	}
	for i := 0; i < workers; i++ {
		pool.wg.Add(1)
		go pool.worker()
	}
	return pool
}

func (p *UploadWorkerPool) worker() {
	defer p.wg.Done()
	for job := range p.jobs {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		err := p.storage.PutObject(ctx, job.Key, job.ContentType, job.Data)
		cancel()
		if err != nil && p.logger != nil {
			p.logger.Warn("async_upload_failed", "key", job.Key, "error", err)
		}
	}
}

// Enqueue submits an upload copy non-blockingly and returns false when the pool is full or closed.
func (p *UploadWorkerPool) Enqueue(job UploadJob) bool {
	if p == nil {
		return false
	}
	copied := make([]byte, len(job.Data))
	copy(copied, job.Data)
	job.Data = copied

	p.mu.Lock()
	defer p.mu.Unlock()
	if p.closed {
		return false
	}
	select {
	case p.jobs <- job:
		return true
	default:
		return false
	}
}

// Shutdown stops accepting new jobs and waits for all queued uploads to finish.
func (p *UploadWorkerPool) Shutdown() {
	p.mu.Lock()
	if !p.closed {
		p.closed = true
		close(p.jobs)
	}
	p.mu.Unlock()
	p.wg.Wait()
}
