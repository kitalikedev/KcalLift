package observability

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"sync/atomic"
	"time"
)

// Metrics tracks lightweight runtime counters exported in Prometheus text format.
type Metrics struct {
	httpRequests     atomic.Uint64
	httpErrors5xx    atomic.Uint64
	httpLatencyMSSum atomic.Uint64
	slowQueries      atomic.Uint64
}

// NewMetrics initializes an empty Metrics registry.
func NewMetrics() *Metrics {
	return &Metrics{}
}

// ObserveHTTP records a completed HTTP request, status class, and latency in milliseconds.
func (m *Metrics) ObserveHTTP(status int, latencyMS int64) {
	if m == nil {
		return
	}
	m.httpRequests.Add(1)
	if status >= http.StatusInternalServerError {
		m.httpErrors5xx.Add(1)
	}
	if latencyMS > 0 {
		m.httpLatencyMSSum.Add(uint64(latencyMS))
	}
}

// IncSlowQuery increments the slow SQL query counter (> threshold).
func (m *Metrics) IncSlowQuery() {
	if m == nil {
		return
	}
	m.slowQueries.Add(1)
}

// PrometheusText renders metrics in standard Prometheus text exposition format.
func (m *Metrics) PrometheusText() string {
	reqs := m.httpRequests.Load()
	errs := m.httpErrors5xx.Load()
	latSum := m.httpLatencyMSSum.Load()
	slow := m.slowQueries.Load()

	return fmt.Sprintf(`# HELP http_requests_total Total HTTP requests handled by KcalLift API.
# TYPE http_requests_total counter
http_requests_total %d
# HELP http_request_errors_5xx_total Total HTTP 5xx error responses.
# TYPE http_request_errors_5xx_total counter
http_request_errors_5xx_total %d
# HELP http_request_duration_ms_sum Cumulative HTTP request duration in milliseconds.
# TYPE http_request_duration_ms_sum counter
http_request_duration_ms_sum %d
# HELP db_slow_queries_total Total SQL queries exceeding configured threshold.
# TYPE db_slow_queries_total counter
db_slow_queries_total %d
`, reqs, errs, latSum, slow)
}

// WebhookAlerter sends critical operational alerts to an external webhook URL without secrets or PII.
type WebhookAlerter struct {
	webhookURL string
	client     *http.Client
}

// NewWebhookAlerter creates a WebhookAlerter (no-op when webhookURL is empty).
func NewWebhookAlerter(webhookURL string) *WebhookAlerter {
	return &WebhookAlerter{
		webhookURL: strings.TrimSpace(webhookURL),
		client:     &http.Client{Timeout: 3 * time.Second},
	}
}

// AlertPayload is the structured JSON alert dispatched on 5xx spikes or slow queries.
type AlertPayload struct {
	Severity  string `json:"severity"`
	Event     string `json:"event"`
	Message   string `json:"message"`
	Timestamp string `json:"timestamp"`
}

// Send dispatches an alert synchronously with bounded context timeout.
func (w *WebhookAlerter) Send(ctx context.Context, severity, event, message string) error {
	if w == nil || w.webhookURL == "" {
		return nil
	}
	payload, err := json.Marshal(AlertPayload{
		Severity:  severity,
		Event:     event,
		Message:   message,
		Timestamp: time.Now().UTC().Format(time.RFC3339),
	})
	if err != nil {
		return err
	}
	reqCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(reqCtx, http.MethodPost, w.webhookURL, bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := w.client.Do(req)
	if err != nil {
		return err
	}
	defer func() { _ = resp.Body.Close() }()
	return nil
}
