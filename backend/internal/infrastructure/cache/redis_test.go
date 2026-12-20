package cache

import (
	"context"
	"testing"
)

func TestPingerNilClient(t *testing.T) {
	pinger := NewPinger(nil)
	if err := pinger.Check(context.Background()); err == nil {
		t.Fatalf("expected error for nil redis client")
	}
}

func TestNewRedisClientUnreachable(t *testing.T) {
	client := NewRedisClient("127.0.0.1:1", "", 0)
	defer func() { _ = client.Close() }()

	pinger := NewPinger(client)
	if err := pinger.Check(context.Background()); err == nil {
		t.Fatalf("expected error pinging unreachable redis")
	}
}
