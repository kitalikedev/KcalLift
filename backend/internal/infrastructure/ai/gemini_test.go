package ai

import (
	"context"
	"testing"

	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

func TestGeminiMissingKey(t *testing.T) {
	g := NewGeminiAnalyzer("")
	if _, err := g.Analyze(context.Background(), domain.AnalyzeMealInput{Note: "pho"}); err == nil {
		t.Fatalf("expected error when GEMINI_API_KEY is missing")
	}
}
