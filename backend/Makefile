.PHONY: help build run test clean docker-build docker-up docker-down lint fmt

APP_NAME=titanium
VERSION=1.0.7
DOCKER_REGISTRY=titanium
GO=go
GOFMT=gofmt
GOLINT=golangci-lint

help:
	@echo "Titanium Trading Engine - Make Commands"
	@echo "========================================"
	@echo "build              - Build the application binary"
	@echo "run                - Run the application locally"
	@echo "test               - Run unit tests"
	@echo "clean              - Clean build artifacts"
	@echo "docker-build       - Build Docker image"
	@echo "docker-up          - Start Docker Compose stack"
	@echo "docker-down        - Stop Docker Compose stack"
	@echo "docker-logs        - Show Docker logs"
	@echo "lint               - Run linter"
	@echo "fmt                - Format code"
	@echo "migrate            - Run database migrations"
	@echo "seed               - Seed database with sample data"
	@echo "coverage           - Generate code coverage"

build:
	@echo "Building $(APP_NAME) v$(VERSION)..."
	$(GO) build -o bin/$(APP_NAME) -v ./cmd/titanium
	@echo "Binary built: bin/$(APP_NAME)"

run: build
	@echo "Running $(APP_NAME)..."
	./bin/$(APP_NAME)

test:
	@echo "Running tests..."
	$(GO) test -v -cover ./...

coverage:
	@echo "Generating code coverage..."
	$(GO) test -coverprofile=coverage.out ./...
	$(GO) tool cover -html=coverage.out -o coverage.html
	@echo "Coverage report: coverage.html"

clean:
	@echo "Cleaning build artifacts..."
	rm -rf bin/
	rm -f coverage.out coverage.html
	$(GO) clean

fmt:
	@echo "Formatting code..."
	$(GOFMT) -s -w .

lint:
	@echo "Running linter..."
	$(GOLINT) run ./...

mod-tidy:
	@echo "Tidying Go modules..."
	$(GO) mod tidy

mod-download:
	@echo "Downloading Go modules..."
	$(GO) mod download

docker-build:
	@echo "Building Docker image $(DOCKER_REGISTRY)/$(APP_NAME):$(VERSION)..."
	docker build -t $(DOCKER_REGISTRY)/$(APP_NAME):$(VERSION) .
	docker tag $(DOCKER_REGISTRY)/$(APP_NAME):$(VERSION) $(DOCKER_REGISTRY)/$(APP_NAME):latest
	@echo "Docker image built successfully"

docker-up:
	@echo "Starting Docker Compose stack..."
	docker-compose up -d
	@echo "Services started. Waiting for health checks..."
	sleep 10
	docker-compose ps

docker-down:
	@echo "Stopping Docker Compose stack..."
	docker-compose down -v
	@echo "Services stopped and volumes removed"

docker-logs:
	docker-compose logs -f

docker-logs-titanium:
	docker-compose logs -f titanium

docker-logs-postgres:
	docker-compose logs -f postgres

docker-logs-redis:
	docker-compose logs -f redis

postgres-cli:
	docker-compose exec postgres psql -U titanium -d titanium_db

redis-cli:
	docker-compose exec redis redis-cli -a titanium_redis_pass_2026

migrate-up:
	@echo "Running database migrations..."
	$(GO) run ./cmd/migrate/main.go up

migrate-down:
	@echo "Rolling back database migrations..."
	$(GO) run ./cmd/migrate/main.go down

seed:
	@echo "Seeding database..."
	$(GO) run ./cmd/seed/main.go

setup-local:
	@echo "Setting up local development environment..."
	cp .env.example .env
	$(GO) mod download
	docker-compose up -d postgres redis
	sleep 5
	@echo "Local environment ready!"

dev:
	@echo "Running in development mode with hot reload..."
	which air > /dev/null || go install github.com/cosmtrek/air@latest
	air

bench:
	@echo "Running benchmarks..."
	$(GO) test -bench=. -benchmem ./...

security-scan:
	@echo "Running security scan..."
	which gosec > /dev/null || go install github.com/securego/gosec/v2/cmd/gosec@latest
	gosec ./...

deps-check:
	@echo "Checking for vulnerable dependencies..."
	which nancy > /dev/null || go install github.com/sonatype-nexus-community/nancy@latest
	nancy sleuth

version:
	@echo "$(APP_NAME) v$(VERSION)"

info:
	@echo "Application: $(APP_NAME)"
	@echo "Version: $(VERSION)"
	@echo "Go Version: $(shell go version)"
	@echo "Platform: $(shell go env GOOS)/$(shell go env GOARCH)"

# Health check endpoints
health-check:
	@curl -s http://localhost:3000/api/v1/health | jq .

ping:
	@curl -s -I http://localhost:3000/api/v1/health | head -1

# Docker cleanup
docker-clean:
	@echo "Cleaning Docker resources..."
	docker image prune -af
	docker container prune -f
	docker volume prune -f

# All-in-one development setup
dev-setup: clean mod-tidy lint fmt docker-build docker-up
	@echo "Development environment ready!"
	@echo "Access the application at:"
	@echo "  API: http://localhost:3000"
	@echo "  Prometheus: http://localhost:9091"
	@echo "  Grafana: http://localhost:3001 (admin/admin_password_2026)"
	@echo "  Jaeger: http://localhost:16686"

# Production build
prod-build: clean mod-tidy lint
	@echo "Building for production..."
	CGO_ENABLED=0 GOOS=linux GOARCH=amd64 $(GO) build -a -installsuffix cgo -ldflags="-w -s" -o bin/$(APP_NAME)-prod ./cmd/titanium
	@echo "Production binary: bin/$(APP_NAME)-prod"

.DEFAULT_GOAL := help
