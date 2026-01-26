# Package Setup Guide

This document describes all dependencies and package configurations for the TITANIUM trading platform.

## Backend Dependencies (Go)

### Core Framework
```
github.com/gofiber/fiber/v3     # High-performance HTTP framework
gorm.io/gorm                     # ORM for database operations
gorm.io/driver/postgres          # PostgreSQL driver
```

### Infrastructure
```
github.com/redis/go-redis/v9     # Redis client
nhooyr.io/websocket              # WebSocket client for market streams
github.com/spf13/viper           # Configuration management
go.uber.org/zap                  # Structured logging
```

### Utilities
```
github.com/google/uuid           # UUID generation
github.com/shopspring/decimal    # Precise decimal arithmetic
gorm.io/datatypes               # GORM JSON type support
```

### Observability
```
github.com/prometheus/client_golang  # Prometheus metrics
go.opentelemetry.io/otel            # OpenTelemetry tracing
```

### Go Module Setup

```bash
# Initialize go module (already done)
cd backend
go mod init github.com/titanium-trading/backend

# Download dependencies
go mod download

# Verify dependencies
go mod verify

# Tidy up unused dependencies
go mod tidy
```

### go.mod Overview

```go
module github.com/titanium-trading/backend

go 1.23

require (
    github.com/gofiber/fiber/v3 v3.0.0-beta.4
    github.com/google/uuid v1.6.0
    github.com/redis/go-redis/v9 v9.7.1
    github.com/shopspring/decimal v1.4.0
    github.com/spf13/viper v1.19.0
    go.uber.org/zap v1.27.0
    gorm.io/datatypes v1.2.5
    gorm.io/driver/postgres v1.5.11
    gorm.io/gorm v1.30.0
    nhooyr.io/websocket v1.8.17
)
```

---

## Frontend Dependencies (Node.js)

### Core Framework
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.22.0"
}
```

### Build Tools
```json
{
  "vite": "^5.1.0",
  "@vitejs/plugin-react": "^4.2.1"
}
```

### Styling
```json
{
  "tailwindcss": "^3.4.1",
  "postcss": "^8.4.35",
  "autoprefixer": "^10.4.17"
}
```

### UI Components
```json
{
  "lucide-react": "^0.330.0"
}
```

### HTTP Client
```json
{
  "axios": "^1.6.7"
}
```

### NPM Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Verify installation
npm list --depth=0
```

### package.json Overview

```json
{
  "name": "titanium-frontend",
  "version": "1.0.7",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "axios": "^1.6.7",
    "lucide-react": "^0.330.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "^10.4.17",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "vite": "^5.1.0"
  }
}
```

---

## Docker Images

### Application Stack

| Image | Version | Purpose |
|-------|---------|---------|
| `golang:1.23-alpine` | Build stage | Go compilation |
| `alpine:3.19` | Runtime | Minimal runtime container |
| `postgres:16-alpine` | Latest | Primary database |
| `redis:7-alpine` | Latest | Cache and pub/sub |

### Observability Stack

| Image | Version | Purpose |
|-------|---------|---------|
| `prom/prometheus:latest` | Latest | Metrics collection |
| `grafana/grafana:latest` | Latest | Metrics visualization |
| `jaegertracing/all-in-one:latest` | Latest | Distributed tracing |

### Utility

| Image | Version | Purpose |
|-------|---------|---------|
| `containrrr/watchtower:latest` | Latest | Auto container updates |

---

## Version Requirements

### Minimum Versions

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| Go | 1.21 | 1.23 |
| Node.js | 18.0 | 20.x LTS |
| Docker | 24.0 | 25.x |
| Docker Compose | 2.20 | 2.24+ |
| PostgreSQL | 15 | 16 |
| Redis | 6 | 7 |

### Compatibility Notes

1. **Go 1.23**: Required for latest generics features used in repository pattern
2. **Node.js 18+**: Required for Vite 5 and modern ES modules
3. **PostgreSQL 16**: Recommended for JSON performance improvements
4. **Redis 7**: Required for improved pub/sub and streams

---

## Updating Dependencies

### Backend (Go)

```bash
# Update all dependencies
go get -u ./...

# Update specific dependency
go get -u github.com/gofiber/fiber/v3

# Check for vulnerabilities
go list -m all | xargs -n1 go get -u
govulncheck ./...
```

### Frontend (Node.js)

```bash
# Check outdated packages
npm outdated

# Update all dependencies
npm update

# Update to latest major versions (careful!)
npx npm-check-updates -u
npm install

# Security audit
npm audit
npm audit fix
```

---

## IDE Setup

### VS Code Extensions

```json
{
  "recommendations": [
    "golang.go",
    "dbaeumer.vscode-eslint",
    "bradlc.vscode-tailwindcss",
    "ms-azuretools.vscode-docker",
    "humao.rest-client"
  ]
}
```

### Go Tools

```bash
# Install Go tools
go install golang.org/x/tools/gopls@latest
go install github.com/go-delve/delve/cmd/dlv@latest
go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest
```

---

## Troubleshooting Package Issues

### Go Module Issues

```bash
# Clear module cache
go clean -modcache

# Re-download dependencies
go mod download

# Verify checksums
go mod verify
```

### NPM Issues

```bash
# Clear npm cache
npm cache clean --force

# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Docker Issues

```bash
# Remove all unused images
docker image prune -a

# Rebuild without cache
docker compose build --no-cache
```
