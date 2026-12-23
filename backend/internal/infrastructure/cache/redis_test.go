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

func TestNewRedisClientFromURL(t *testing.T) {
	client, err := NewRedisClientFromURL("rediss://default:secret@example.com:6379")
	if err != nil {
		t.Fatalf("expected valid rediss URL to parse, got error: %v", err)
	}
	defer func() { _ = client.Close() }()

	if client.Options().TLSConfig == nil {
		t.Fatalf("expected TLSConfig to be enabled for rediss:// URL")
	}

	if _, err := NewRedisClientFromURL("://bad-url"); err == nil {
		t.Fatalf("expected error for malformed redis URL")
	}
}
