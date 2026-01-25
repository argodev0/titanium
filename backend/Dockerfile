# Multi-stage Dockerfile for Titanium Trading Engine
# Stage 1: Build stage
FROM golang:1.23-alpine AS builder

# Install build dependencies
RUN apk add --no-cache git ca-certificates tzdata

WORKDIR /build

# Copy go.mod only (generate go.sum in container)
COPY go.mod ./

# Download dependencies (allow generating go.sum within container)
RUN GOPROXY=https://proxy.golang.org,direct go mod tidy -v && go mod download

# Copy source code
COPY . .

# Build binary
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o /build/titanium ./cmd/titanium

# Stage 2: Runtime stage
FROM alpine:3.19

RUN apk --no-cache add ca-certificates tzdata curl tini

WORKDIR /app

# Create logs directory
RUN mkdir -p /app/logs && chmod 755 /app/logs

# Copy binary from builder
COPY --from=builder /build/titanium .

# Create non-root user
RUN addgroup -g 1000 -S titanium && \
    adduser -u 1000 -S titanium -G titanium

USER titanium

# Expose ports
EXPOSE 3000 9090

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/api/v1/health || exit 1

# Run application with tini as init process
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["./titanium"]
