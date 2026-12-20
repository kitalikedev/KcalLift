package storage

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"strings"
)

// LocalObjectStorage writes meal images to a restricted local directory (dev fallback).
type LocalObjectStorage struct {
	baseDir string
}

// NewLocalObjectStorage initializes a local disk storage adapter.
func NewLocalObjectStorage(baseDir string) *LocalObjectStorage {
	return &LocalObjectStorage{baseDir: filepath.Clean(baseDir)}
}

// PutObject validates the key against path traversal and writes the image bytes.
func (s *LocalObjectStorage) PutObject(ctx context.Context, key, _ string, data []byte) error {
	if err := ctx.Err(); err != nil {
		return err
	}
	cleanKey := filepath.Clean(strings.TrimLeft(key, "/"))
	if cleanKey == "." || strings.Contains(cleanKey, "..") {
		return fmt.Errorf("invalid object key %q", key)
	}
	target := filepath.Join(s.baseDir, cleanKey)
	if !strings.HasPrefix(target, s.baseDir+string(filepath.Separator)) && target != s.baseDir {
		return fmt.Errorf("object path escapes base directory")
	}
	if err := os.MkdirAll(filepath.Dir(target), 0o750); err != nil {
		return fmt.Errorf("create upload directory: %w", err)
	}
	if err := os.WriteFile(target, data, 0o600); err != nil {
		return fmt.Errorf("write object: %w", err)
	}
	return nil
}
