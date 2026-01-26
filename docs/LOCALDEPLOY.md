# Local Development Deployment

This guide covers setting up TITANIUM for local development on your machine.

## Prerequisites

Ensure you have the following installed:

- **Docker Desktop** (or Docker Engine + Docker Compose)
- **Node.js 18+** (for frontend development)
- **Go 1.23+** (optional, for backend development without Docker)
- **Git**

### Verify Installation

```bash
docker --version        # Docker version 25.x.x
docker compose version  # Docker Compose version 2.24.x
node --version          # v18.x.x or v20.x.x
go version              # go version go1.23.x
```

---

## Quick Start (Docker)

### 1. Clone Repository

```bash
git clone https://github.com/coder7529/titanium.git
cd titanium
```

### 2. Start Backend Services

```bash
cd backend
docker compose up -d
```

This starts:
- PostgreSQL 16 (port 5432)
- Redis 7 (port 6379)
- Titanium Engine (port 3000)
- Prometheus (port 9091)
- Grafana (port 3001)
- Jaeger (port 16686)

### 3. Verify Backend

```bash
# Check container status
docker compose ps

# Check health endpoint
curl http://localhost:3000/api/v1/health

# Check debug endpoint
curl http://localhost:3000/api/v1/debug
```

Expected health response:
```json
{
  "status": "ok",
  "message": "Titanium Trading Engine v1.0.7"
}
```

### 4. Start Frontend

```bash
cd ../frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

### 5. Access Dashboard

Open your browser to http://localhost:5173/dashboard

---

## Development Without Docker

### Backend Development

```bash
cd backend

# Start only infrastructure (database, cache)
docker compose up -d postgres redis

# Run Go application directly
export TITANIUM_DATABASE_HOST=localhost
export TITANIUM_REDIS_HOST=localhost
go run cmd/titanium/main.go
```

### Frontend Development

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

---

## Configuration

### Environment Variables

Create a `.env` file in `backend/` for local overrides:

```bash
# .env
TITANIUM_ENV=development
TITANIUM_SERVER_PORT=3000

# Database (use localhost when running Go directly)
TITANIUM_DATABASE_HOST=localhost
TITANIUM_DATABASE_PORT=5432
TITANIUM_DATABASE_USER=titanium
TITANIUM_DATABASE_PASSWORD=titanium_secure_pass_2026
TITANIUM_DATABASE_DBNAME=titanium_db

# Redis (use localhost when running Go directly)
TITANIUM_REDIS_HOST=localhost
TITANIUM_REDIS_PORT=6379
TITANIUM_REDIS_PASSWORD=titanium_redis_pass_2026

# Market Data - Binance Futures
TITANIUM_MARKET_WEBSOCKET_URL=wss://fstream.binance.com
TITANIUM_MARKET_REST_URL=https://fapi.binance.com
TITANIUM_MARKET_SYMBOLS=BTCUSDT,ETHUSDT,SOLUSDT,NEARUSDT,AVAXUSDT,LINKUSDT
```

### Vite Proxy Configuration

The frontend proxies API requests to the backend. See `frontend/vite.config.js`:

```javascript
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
})
```

---

## Database Management

### Access PostgreSQL

```bash
# Using docker exec
docker exec -it titanium-postgres psql -U titanium -d titanium_db

# Using psql client
psql -h localhost -U titanium -d titanium_db
```

### Run Migrations

Migrations are auto-applied on startup. To manually run:

```bash
# Inside container
docker exec titanium-engine /app/titanium migrate

# Or using Go directly
cd backend
go run cmd/titanium/main.go migrate
```

### Reset Database

```bash
docker compose down -v  # -v removes volumes
docker compose up -d
```

---

## Redis Management

### Access Redis CLI

```bash
docker exec -it titanium-redis redis-cli -a titanium_redis_pass_2026
```

### Common Commands

```bash
# Check connection
PING

# View all keys
KEYS *

# Clear all data
FLUSHALL
```

---

## Viewing Logs

### All Services

```bash
docker compose logs -f
```

### Specific Service

```bash
docker compose logs -f titanium
docker compose logs -f postgres
docker compose logs -f redis
```

### Application Logs

```bash
# Engine logs
docker logs titanium-engine -f --tail 100

# Filter by level
docker logs titanium-engine 2>&1 | grep "error"
```

---

## Hot Reload Development

### Backend (Air)

Install Air for Go hot reload:

```bash
go install github.com/air-verse/air@latest

# Create .air.toml in backend/
cd backend
air init

# Run with Air
air
```

### Frontend (Vite)

Vite has hot reload by default:

```bash
npm run dev
```

---

## Testing

### Backend Tests

```bash
cd backend
go test ./...

# With coverage
go test -cover ./...

# Verbose
go test -v ./...
```

### Frontend Tests

```bash
cd frontend
npm test  # If configured
```

---

## Common Development Tasks

### Rebuild Container After Code Changes

```bash
docker compose up -d --build titanium
```

### Restart Specific Service

```bash
docker compose restart titanium
```

### View Container Resources

```bash
docker stats
```

### Clean Up

```bash
# Stop all services
docker compose down

# Stop and remove volumes
docker compose down -v

# Remove unused Docker resources
docker system prune -a
```

---

## Monitoring Dashboards

### Grafana

1. Open http://localhost:3001
2. Default login: admin / admin
3. Navigate to Dashboards

### Prometheus

1. Open http://localhost:9091
2. Query metrics like `titanium_http_requests_total`

### Jaeger (Tracing)

1. Open http://localhost:16686
2. Select "titanium" service
3. Find traces

---

## Troubleshooting

### Port Conflicts

If ports are already in use:

```bash
# Find process using port
lsof -i :3000
netstat -tulpn | grep 3000

# Change port in docker-compose.yml
ports:
  - "3001:3000"  # Map to different host port
```

### Container Won't Start

```bash
# Check logs
docker compose logs titanium

# Check container status
docker inspect titanium-engine

# Rebuild
docker compose up -d --build titanium
```

### Database Connection Failed

```bash
# Verify postgres is running
docker compose ps postgres

# Check postgres logs
docker compose logs postgres

# Test connection
docker exec titanium-postgres pg_isready -U titanium
```

### WebSocket Connection Issues

Check backend logs for WebSocket debug messages:

```bash
docker logs titanium-engine 2>&1 | grep "WS_DEBUG"
```

---

## Next Steps

- [PRODUCTIONDEPLOY.md](PRODUCTIONDEPLOY.md) - Deploy to production
- [TROUBLESHOOTING.md](TROUBLESHOOTING.md) - Common issues and solutions
