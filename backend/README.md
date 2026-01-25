# Titanium Trading Engine - Backend

A high-performance, low-latency algorithmic trading backend built with Go 1.25+. Designed for production-grade trading systems with real-time market data processing, strategy backtesting, and bot management.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                    Frontend (React TypeScript)                   │
└─────────────────────────────────────────────────────────────────┘
                              ↓ REST API
┌─────────────────────────────────────────────────────────────────┐
│                    Fiber v3 REST API Layer                       │
├─────────────────────────────────────────────────────────────────┤
│  /api/v1/strategies  │  /api/v1/bots  │  /api/v1/portfolio     │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│            Event-Driven Architecture (Channel-Based)            │
├─────────────────────────────────────────────────────────────────┤
│  EventBus → Market Data Events → Strategy Engine → Order Signals│
└─────────────────────────────────────────────────────────────────┘
                    ↓              ↓              ↓
    ┌──────────────┴──┬───────────┴──┐    ┌────────────────┐
    ↓                 ↓               ↓    ↓                ↓
 WebSocket      Event Handlers   Strategy  Order          Cache
 Streams        (Workers)        Workers   Executor       (Redis)
    ↓                                         ↓
┌──────────────────────────────────────────────────────────┐
│         PostgreSQL Database (Orders, Users, etc)        │
└──────────────────────────────────────────────────────────┘
```

## Key Features

- **High-Performance**: Built with Fiber v3 for extreme throughput
- **Low-Latency**: Event-driven architecture using Go channels
- **Concurrent Processing**: Generic worker pools for scalability
- **Real-Time Market Data**: WebSocket support (nhooyr.io/websocket)
- **Strategy Backtesting**: In-memory backtesting engine
- **Multi-Exchange**: Support for Binance and Hyperliquid
- **Distributed Tracing**: OpenTelemetry integration for debugging
- **Production-Ready**: Docker, Prometheus, Grafana monitoring

## Tech Stack (2026)

- **Language**: Go 1.25+
- **API Framework**: Fiber v3 (fasthttp)
- **WebSocket**: nhooyr.io/websocket
- **Database**: PostgreSQL 16 + GORM
- **Cache**: Redis 7
- **Logging**: Uber Zap
- **Configuration**: Viper
- **Monitoring**: Prometheus + Grafana
- **Tracing**: Jaeger + OpenTelemetry

## Project Structure

```
backend/
├── cmd/
│   └── titanium/
│       └── main.go              # Application entry point
├── internal/
│   ├── config/
│   │   └── config.go            # Configuration management (Viper)
│   ├── domain/
│   │   └── models.go            # GORM domain models
│   ├── repository/
│   │   └── base.go              # Generic repository pattern
│   ├── service/
│   │   └── database.go          # Database initialization
│   ├── handler/
│   │   └── api.go               # REST API handlers
│   ├── engine/
│   │   ├── event_bus.go         # Event-driven architecture
│   │   └── strategy.go          # Strategy execution engine
│   └── websocket/
│       └── market_stream.go     # WebSocket market data
├── pkg/
│   ├── logger/
│   │   └── logger.go            # Zap structured logging
│   ├── cache/
│   │   └── cache.go             # Redis cache layer
│   └── telemetry/
│       └── traces.go            # OpenTelemetry setup
├── migrations/
│   └── *.sql                    # Database migrations
├── go.mod / go.sum              # Go dependencies
├── Dockerfile                   # Multi-stage Docker build
├── docker-compose.yml           # Full stack orchestration
├── config.yaml                  # Configuration file
└── prometheus.yml               # Prometheus config
```

## Quick Start

### Prerequisites

- Docker & Docker Compose 20.10+
- Go 1.25+ (for local development)
- PostgreSQL 16+ (if running without Docker)
- Redis 7+ (if running without Docker)

### Option 1: Docker Compose (Recommended)

```bash
# Clone and navigate to backend
cd backend

# Copy example environment
cp .env.example .env

# Start full stack (Go app + PostgreSQL + Redis + Prometheus + Grafana + Jaeger)
docker-compose up -d

# Check services
docker-compose ps

# View logs
docker-compose logs -f titanium

# Verify health
curl http://localhost:3000/api/v1/health
```

### Option 2: Local Development

```bash
# Install dependencies
go mod download

# Setup PostgreSQL locally
createdb titanium_db
createuser titanium -P  # Password: titanium_secure_pass_2026

# Setup Redis locally
redis-server

# Set environment variables or copy .env
cp .env.example .env
source .env

# Run migrations
go run ./cmd/titanium/migrate.go

# Start the application
go run ./cmd/titanium/main.go
```

## Core Components Explained

### 1. Event-Driven Architecture (`internal/engine/event_bus.go`)

Instead of polling for data, the system uses channels to push events:

```go
// Market data arrives via WebSocket
// → Published to EventBus
// → Distributed to StrategyWorkers via channels
// → Strategies evaluate and generate OrderSignals
// → Signals → OrderExecutor → Exchange API

eventBus.Subscribe(EventMarketData, handleMarketData)
eventBus.Publish(ctx, &Event{
    Type: EventMarketData,
    Data: map[string]interface{}{"tick": tick},
})
```

### 2. Generic Repository Pattern (`internal/repository/base.go`)

Reusable repository for all domain entities:

```go
// Single definition works for User, Strategy, Bot, Order, etc.
repo := NewRepository[User](db)
user, err := repo.GetByID(ctx, userID)
users, err := repo.FindBy(ctx, map[string]interface{}{"is_active": true}, 10, 0)
```

### 3. WebSocket Market Data (`internal/websocket/market_stream.go`)

Auto-reconnecting WebSocket with event publishing:

```go
stream := NewMarketDataStream(wsURL, symbols, eventBus, reconnectDelay)
stream.Connect(ctx)
go stream.Listen(ctx) // Auto-reconnects on disconnect
```

### 4. Strategy Execution (`internal/engine/strategy.go`)

Concurrent strategy evaluation with worker pools:

```go
engine := NewStrategyEngine(eventBus, 16, 5000)
engine.RegisterStrategy(botID, "BTCUSDT", config)
// Market ticks are evaluated by workers in parallel
```

### 5. REST API (`internal/handler/api.go`)

RESTful endpoints mirroring the frontend architecture:

```
POST   /api/v1/strategies           - Create strategy
POST   /api/v1/strategies/:id/backtest - Run backtest
POST   /api/v1/bots                 - Deploy bot
POST   /api/v1/bots/:id/start       - Start bot
POST   /api/v1/bots/:id/stop        - Stop bot
GET    /api/v1/portfolio            - Get portfolio
GET    /api/v1/market/tickers       - Get market data
```

## API Examples

### Create Strategy

```bash
curl -X POST http://localhost:3000/api/v1/strategies \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "RSI Mean Reversion v2",
    "symbol": "BTCUSDT",
    "timeframe": "15m",
    "logic_prompt": "Buy when RSI < 30, Sell when RSI > 70",
    "parameters": {
      "rsi_period": 14,
      "rsi_threshold": 30
    }
  }'
```

### Deploy Bot

```bash
curl -X POST http://localhost:3000/api/v1/bots \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "strategy_id": "650e8400-e29b-41d4-a716-446655440001",
    "account_id": "750e8400-e29b-41d4-a716-446655440002",
    "name": "Solana High-Freq",
    "symbol": "SOLUSDT",
    "order_size": 100,
    "leverage": 5,
    "execution_mode": "dry_run"
  }'
```

### Run Backtest

```bash
curl -X POST http://localhost:3000/api/v1/strategies/650e8400-e29b-41d4-a716-446655440001/backtest \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "timeframe": "1h",
    "duration": 30,
    "start_date": "2025-12-01",
    "end_date": "2026-01-25"
  }'
```

## Monitoring & Observability

### Grafana (UI: http://localhost:3001)
- **Username**: admin
- **Password**: admin_password_2026
- Pre-configured dashboards for:
  - Trading Engine Performance
  - Order Latency
  - Strategy Metrics
  - System Health

### Prometheus (http://localhost:9091)
- Collects metrics every 5 seconds from `/metrics`
- Queries example: `rate(order_execution_duration_seconds[5m])`

### Jaeger Tracing (http://localhost:16686)
- Distributed tracing for individual requests
- Track order execution flow across microservices

## Database Schema

### Key Tables
- `users` - Trading accounts
- `accounts` - Exchange connections (Binance, Hyperliquid)
- `strategies` - Strategy definitions
- `bots` - Deployed bot instances
- `orders` - Trade executions
- `market_data` - OHLCV candles
- `portfolio_snapshots` - Historical portfolio states

## Performance Tuning

### Concurrency Configuration

```yaml
engine:
  max_workers: 16          # CPU cores * 2
  order_buffer_size: 1000  # Max pending orders
  market_data_buffer: 5000 # Max ticks in queue
  strategy_buffer: 500     # Max signals pending
```

### Database Optimization

```yaml
database:
  max_conns: 25  # Connection pool size
  min_conns: 5   # Min idle connections
```

### Redis Caching

```go
// Cache order book for instant access
cache.Set(ctx, cache.KeyOrderBook("BTCUSDT"), orderBook, 100*time.Millisecond)
```

## Extension Points

### Adding a New Strategy

```go
func (sw *StrategyWorker) evaluateCustomStrategy(ctx context.Context, tick *engine.MarketDataTick) (*engine.OrderSignal, error) {
    // Your strategy logic here
    // Return signal when conditions met
}
```

### Adding Exchange Support

```go
// In config.yaml
market:
  exchanges:
    - Binance
    - Hyperliquid
    - MyCustomExchange  # Add new exchange
```

## Deployment

### Production Checklist

- [ ] Update database credentials in `.env`
- [ ] Configure real exchange API keys
- [ ] Set `TITANIUM_ENV=production`
- [ ] Enable Jaeger tracing for debugging
- [ ] Setup SSL/TLS termination (nginx/caddy)
- [ ] Configure monitoring alerts in Prometheus
- [ ] Setup backup strategy for PostgreSQL
- [ ] Enable audit logging

### Scaling

```bash
# Scale strategy workers
docker-compose up -d --scale titanium=3

# Use load balancer (nginx) in front
```

## Troubleshooting

### WebSocket Connection Issues
```bash
# Check WebSocket connectivity
curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" \
  wss://stream.binance.com:9443/ws/btcusdt@ticker
```

### Database Connection Issues
```bash
# Check PostgreSQL
docker-compose exec postgres psql -U titanium -d titanium_db -c "SELECT 1;"
```

### Redis Connection Issues
```bash
# Check Redis
docker-compose exec redis redis-cli ping
```

## Development Roadmap

- [ ] Machine learning strategy optimization
- [ ] Multi-pair correlation analysis
- [ ] Options trading support
- [ ] Perpetual futures leverage trading
- [ ] Risk management engine improvements
- [ ] Historical data ingestion pipeline
- [ ] Advanced backtesting with Monte Carlo
- [ ] Paper trading mode

## Contributing

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Make changes and test
3. Submit pull request

## License

Proprietary - Titanium Trading Platform 2026

## Support

For issues, feature requests, or questions:
- GitHub Issues: [Add link]
- Email: support@titanium-trading.local
- Slack: #trading-engine-support

---

**Last Updated**: January 25, 2026
**Version**: 1.0.7
**Status**: Production Ready ✓
