package observability

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
)

func TestMetricsAndWebhookAlerter(t *testing.T) {
	m := NewMetrics()
	m.ObserveHTTP(200, 12)
	m.ObserveHTTP(500, 88)
	m.IncSlowQuery()

	text := m.PrometheusText()
	for _, want := range []string{
		"http_requests_total 2",
		"http_request_errors_5xx_total 1",
		"http_request_duration_ms_sum 100",
		"db_slow_queries_total 1",
	} {
		if !strings.Contains(text, want) {
			t.Fatalf("missing %q in metrics output:\n%s", want, text)
		}
	}

	// No-op when URL is empty
	if err := NewWebhookAlerter("").Send(context.Background(), "warning", "test", "noop"); err != nil {
		t.Fatalf("expected nil on empty webhook URL, got %v", err)
	}

	var hits atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	if err := NewWebhookAlerter(srv.URL).Send(context.Background(), "critical", "panic", "test alert"); err != nil {
		t.Fatalf("webhook send failed: %v", err)
	}
	if hits.Load() != 1 {
		t.Fatalf("expected 1 webhook call, got %d", hits.Load())
	}
}
