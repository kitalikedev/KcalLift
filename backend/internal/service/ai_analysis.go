package service

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
)

const MaxMealImageBytes = 5 * 1024 * 1024

var allowedImageMIMEs = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// DetectAndValidateImageMIME inspects file magic bytes via http.DetectContentType.
func DetectAndValidateImageMIME(data []byte) (mimeType string, ext string, err error) {
	if len(data) == 0 {
		return "", "", nil
	}
	if len(data) > MaxMealImageBytes {
		return "", "", fmt.Errorf("%w: image exceeds maximum size of 5MB", domain.ErrValidation)
	}
	detected := http.DetectContentType(data)
	ext, ok := allowedImageMIMEs[detected]
	if !ok {
		return "", "", fmt.Errorf("%w: unsupported image content type: %s", domain.ErrValidation, detected)
	}
	return detected, ext, nil
}

// UploadEnqueuer submits meal image uploads to an asynchronous background worker pool.
type UploadEnqueuer interface {
	Enqueue(job UploadJob) bool
}

// AIAnalysisService coordinates MIME validation, async upload queueing, retry, and Demo Fallback.
type AIAnalysisService interface {
	AnalyzeMeal(ctx context.Context, userID uuid.UUID, in domain.AnalyzeMealInput) (*domain.AnalyzeMealResult, error)
}

type aiAnalysisService struct {
	analyzer    domain.VisionAnalyzer
	foodRefRepo FoodReferenceReader
	uploadPool  UploadEnqueuer
	timeout     time.Duration
}

// NewAIAnalysisService constructs an AIAnalysisService.
func NewAIAnalysisService(
	analyzer domain.VisionAnalyzer,
	foodRefRepo FoodReferenceReader,
	uploadPool UploadEnqueuer,
	timeout time.Duration,
) AIAnalysisService {
	if timeout <= 0 {
		timeout = 10 * time.Second
	}
	return &aiAnalysisService{
		analyzer:    analyzer,
		foodRefRepo: foodRefRepo,
		uploadPool:  uploadPool,
		timeout:     timeout,
	}
}

func (s *aiAnalysisService) AnalyzeMeal(ctx context.Context, userID uuid.UUID, in domain.AnalyzeMealInput) (*domain.AnalyzeMealResult, error) {
	var imageKey *string
	if len(in.ImageBytes) > 0 {
		mimeType, ext, err := DetectAndValidateImageMIME(in.ImageBytes)
		if err != nil {
			return nil, err
		}
		in.MimeType = mimeType
		key := fmt.Sprintf("meals/%s/%s%s", userID.String(), uuid.NewString(), ext)
		imageKey = &key
		if s.uploadPool != nil {
			s.uploadPool.Enqueue(UploadJob{
				Key:         key,
				ContentType: mimeType,
				Data:        in.ImageBytes,
			})
		}
	}

	foods, _ := s.loadFoods(ctx)

	if in.ForceFallback || s.analyzer == nil {
		return fallbackResult(in.Note, foods, imageKey), nil
	}

	for attempt := 0; attempt < 2; attempt++ {
		callCtx, cancel := context.WithTimeout(ctx, s.timeout)
		res, err := s.analyzer.Analyze(callCtx, in)
		cancel()
		if err == nil {
			res.ImageKey = imageKey
			return &res, nil
		}
		slog.Warn("ai_analyze_failed", "attempt", attempt+1, "error", err)
		if errors.Is(ctx.Err(), context.Canceled) {
			break
		}
	}

	return fallbackResult(in.Note, foods, imageKey), nil
}

func fallbackResult(note string, foods []domain.FoodReference, imageKey *string) *domain.AnalyzeMealResult {
	fb := domain.FallbackEstimate(note, foods, "Demo Fallback active — scrub the portion slider to verify your macros.")
	fb.ImageKey = imageKey
	return &fb
}

func (s *aiAnalysisService) loadFoods(ctx context.Context) ([]domain.FoodReference, error) {
	if s.foodRefRepo == nil {
		return nil, nil
	}
	return s.foodRefRepo.ListFoodReferences(ctx)
}
