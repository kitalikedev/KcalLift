# Stage 1: Build Go API binary
FROM golang:1.27-alpine AS builder
RUN apk add --no-cache gcc musl-dev ca-certificates
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/kcallift-api ./cmd/api
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/kcallift-seed ./cmd/seed

# Stage 2: Minimal non-root runtime
FROM alpine:3.21
RUN apk add --no-cache ca-certificates wget && addgroup -S kcallift && adduser -S kcallift -G kcallift
WORKDIR /app
COPY --from=builder /out/kcallift-api /usr/local/bin/kcallift-api
COPY --from=builder /out/kcallift-seed /usr/local/bin/kcallift-seed
COPY --from=builder /src/migrations /app/migrations
RUN mkdir -p /app/uploads && chown -R kcallift:kcallift /app
USER kcallift
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1
ENTRYPOINT ["/usr/local/bin/kcallift-api"]
