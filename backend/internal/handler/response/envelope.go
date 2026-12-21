package response

import "github.com/gin-gonic/gin"

const RequestIDContextKey = "request_id"

// Pagination captures page metadata on list endpoints.
type Pagination struct {
	Page       int `json:"page"`
	PageSize   int `json:"page_size"`
	TotalItems int `json:"total_items"`
	TotalPages int `json:"total_pages"`
}

// Meta carries request correlation, pagination, and cache status details.
type Meta struct {
	RequestID  string      `json:"request_id"`
	Pagination *Pagination `json:"pagination,omitempty"`
	Cache      string      `json:"cache,omitempty"`
}

// APIError describes a structured error payload returned to clients.
type APIError struct {
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

// Envelope enforces the standardized { data, meta, error } contract.
type Envelope[T any] struct {
	Data  *T        `json:"data"`
	Meta  Meta      `json:"meta"`
	Error *APIError `json:"error"`
}

// RequestID reads the request correlation ID stored by middleware.
func RequestID(c *gin.Context) string {
	if raw, ok := c.Get(RequestIDContextKey); ok {
		if id, ok := raw.(string); ok {
			return id
		}
	}
	return ""
}

// OK writes a success JSON envelope.
func OK[T any](c *gin.Context, status int, data T) {
	OKWithCache(c, status, data, "")
}

// OKWithCache writes a success JSON envelope with optional cache status metadata ("HIT" or "MISS").
func OKWithCache[T any](c *gin.Context, status int, data T, cacheStatus string) {
	c.JSON(status, Envelope[T]{
		Data: &data,
		Meta: Meta{
			RequestID: RequestID(c),
			Cache:     cacheStatus,
		},
		Error: nil,
	})
}

// OKWithPagination writes a success JSON envelope carrying list pagination metadata.
func OKWithPagination[T any](c *gin.Context, status int, data T, pagination *Pagination) {
	c.JSON(status, Envelope[T]{
		Data: &data,
		Meta: Meta{
			RequestID:  RequestID(c),
			Pagination: pagination,
		},
		Error: nil,
	})
}

// Error writes an error JSON envelope with null data.
func Error(c *gin.Context, status int, code, message string, fields map[string]string) {
	c.JSON(status, Envelope[any]{
		Data: nil,
		Meta: Meta{
			RequestID: RequestID(c),
		},
		Error: &APIError{
			Code:    code,
			Message: message,
			Fields:  fields,
		},
	})
}

// DataWithError writes a structured envelope carrying both diagnostic data and error metadata (e.g., degraded /health).
func DataWithError[T any](c *gin.Context, status int, data T, code, message string) {
	c.JSON(status, Envelope[T]{
		Data: &data,
		Meta: Meta{
			RequestID: RequestID(c),
		},
		Error: &APIError{
			Code:    code,
			Message: message,
		},
	})
}
