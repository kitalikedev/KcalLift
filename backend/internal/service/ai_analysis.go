package service

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/kitalikedev/kcallift/backend/internal/domain"
	"github.com/kitalikedev/kcallift/backend/internal/infrastructure/ai"
	"github.com/kitalikedev/kcallift/backend/internal/repository"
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
		return "", "", fmt.Errorf("image exceeds maximum size of 5MB")
	}
	detected := http.DetectContentType(data)
	ext, ok := allowedImageMIMEs[detected]
	if !ok {
		return "", "", fmt.Errorf("unsupported image content type: %s", detected)
	}
	return detected, ext, nil
}

// AIAnalysisService coordinates MIME validation, async upload queueing, retry, and Demo Fallback.
type AIAnalysisService interface {
	AnalyzeMeal(ctx context.Context, userID uuid.UUID, in domain.AnalyzeMealInput) (*domain.AnalyzeMealResult, error)
}

type aiAnalysisService struct {
	analyzer    domain.VisionAnalyzer
	workoutRepo repository.WorkoutRepository
	uploadPool  *UploadWorkerPool
	timeout     time.Duration
}

// NewAIAnalysisService constructs an AIAnalysisService.
func NewAIAnalysisService(
	analyzer domain.VisionAnalyzer,
	workoutRepo repository.WorkoutRepository,
	uploadPool *UploadWorkerPool,
	timeout time.Duration,
) AIAnalysisService {
	if timeout <= 0 {
		timeout = 3500 * time.Millisecond
	}
	return &aiAnalysisService{
		analyzer:    analyzer,
		workoutRepo: workoutRepo,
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
		fb := ai.FallbackEstimate(in.Note, foods, "Demo Fallback active — adjust the portion slider to verify macros.")
		fb.ImageKey = imageKey
		return &fb, nil
	}

	var lastErr error
	for attempt := 0; attempt < 2; attempt++ {
		callCtx, cancel := context.WithTimeout(ctx, s.timeout)
		res, err := s.analyzer.Analyze(callCtx, in)
		cancel()
		if err == nil {
			res.ImageKey = imageKey
			return &res, nil
		}
		lastErr = err
		if errors.Is(ctx.Err(), context.Canceled) {
			break
		}
	}

	reason := "AI analysis timed out or is unavailable — Demo Fallback active."
	if lastErr != nil {
		reason = "Demo Fallback active — scrub the portion slider to verify your macros."
	}
	fb := ai.FallbackEstimate(in.Note, foods, reason)
	fb.ImageKey = imageKey
	return &fb, nil
}

func (s *aiAnalysisService) loadFoods(ctx context.Context) ([]domain.FoodReference, error) {
	if s.workoutRepo == nil {
		return nil, nil
	}
	return s.workoutRepo.ListFoodReferences(ctx)
}
