package database

import (
	"context"
	"testing"
	"time"
)

func TestPingerNilDB(t *testing.T) {
	pinger := NewPinger(nil)
	if err := pinger.Check(context.Background()); err == nil {
		t.Fatalf("expected error for nil postgres DB")
	}
}

func TestNewPostgresInvalidDSN(t *testing.T) {
	if _, err := NewPostgres("postgres://invalid:invalid@127.0.0.1:1/kcallift?sslmode=disable&connect_timeout=1", 200*time.Millisecond, nil); err == nil {
		t.Fatalf("expected error connecting to unreachable postgres")
	}
}
