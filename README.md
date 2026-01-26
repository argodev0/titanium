# TITANIUM Trading Platform

![Version](https://img.shields.io/badge/version-1.0.7-blue.svg)
![Go](https://img.shields.io/badge/Go-1.23-00ADD8.svg)
![React](https://img.shields.io/badge/React-18-61DAFB.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

A high-performance algorithmic trading platform for cryptocurrency futures markets with AI-powered strategy generation, real-time market data streaming, and automated bot execution.

## 🚀 Features

### Trading Engine
- **Real-time Market Data**: WebSocket streams from Binance Futures API
- **Multi-Symbol Support**: BTC, ETH, SOL, NEAR, AVAX, LINK and more
- **Strategy Engine**: AI-powered strategy generation and backtesting
- **Bot Management**: Deploy, monitor, and control trading bots
- **Order Management**: Automated order execution with risk controls

### Technical Stack
- **Backend**: Go 1.23, Fiber v3, GORM, PostgreSQL 16, Redis 7
- **Frontend**: React 18, Vite 5, Tailwind CSS, React Router 6
- **Infrastructure**: Docker, Prometheus, Grafana, Jaeger
- **Exchange APIs**: Binance Futures (USD-M), Hyperliquid (planned)

## 📁 Project Structure

```
titanium/
├── backend/                 # Go trading engine
│   ├── cmd/                 # Application entrypoints
│   ├── internal/            # Internal packages
│   │   ├── config/          # Configuration management
│   │   ├── domain/          # Domain models
│   │   ├── engine/          # Trading engine core
│   │   ├── handler/         # HTTP handlers
│   │   ├── repository/      # Data access layer
│   │   └── websocket/       # WebSocket streams
│   ├── pkg/                 # Shared packages
│   │   ├── cache/           # Redis cache
│   │   ├── database/        # PostgreSQL connection
│   │   └── logger/          # Structured logging
│   ├── migrations/          # Database migrations
│   ├── docker-compose.yml   # Development stack
│   └── Dockerfile           # Container build
├── frontend/                # React dashboard
│   ├── src/
│   │   ├── App.jsx          # Main application
│   │   ├── main.jsx         # Entry point
│   │   └── index.css        # Global styles
│   ├── package.json
│   └── vite.config.js
└── docs/                    # Documentation
    ├── PACKAGESETUP.md
    ├── LOCALDEPLOY.md
    ├── PRODUCTIONDEPLOY.md
    └── TROUBLESHOOTING.md
```

## 🛠 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (for frontend development)
- Go 1.23+ (for backend development)

### One-Command Deploy

```bash
# Clone and deploy
git clone https://github.com/coder7529/titanium.git
cd titanium/backend
docker compose up -d

# Start frontend (separate terminal)
cd ../frontend
npm install && npm run dev
```

### Access Points

| Service | URL | Description |
|---------|-----|-------------|
| Frontend | http://localhost:5173 | React Dashboard |
| Backend API | http://localhost:3000 | REST API |
| Grafana | http://localhost:3001 | Metrics Dashboard |
| Prometheus | http://localhost:9091 | Metrics Collection |
| Jaeger | http://localhost:16686 | Distributed Tracing |

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [PACKAGESETUP.md](docs/PACKAGESETUP.md) | Dependencies and package configuration |
| [LOCALDEPLOY.md](docs/LOCALDEPLOY.md) | Local development setup |
| [PRODUCTIONDEPLOY.md](docs/PRODUCTIONDEPLOY.md) | Production deployment guide |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Common issues and solutions |

## 🔌 API Endpoints

### Health & Status
```
GET /api/v1/health          # Health check
GET /api/v1/debug           # Debug information
```

### Strategies
```
GET    /api/v1/strategies           # List strategies
POST   /api/v1/strategies           # Create strategy
GET    /api/v1/strategies/:id       # Get strategy
PUT    /api/v1/strategies/:id       # Update strategy
DELETE /api/v1/strategies/:id       # Delete strategy
POST   /api/v1/strategies/:id/backtest  # Run backtest
```

### Bots
```
GET    /api/v1/bots                 # List bots
POST   /api/v1/bots                 # Create bot
GET    /api/v1/bots/:id             # Get bot
PUT    /api/v1/bots/:id             # Update bot
DELETE /api/v1/bots/:id             # Delete bot
POST   /api/v1/bots/:id/start       # Start bot
POST   /api/v1/bots/:id/stop        # Stop bot
```

### Orders
```
GET    /api/v1/orders               # List orders
GET    /api/v1/orders/:id           # Get order
POST   /api/v1/orders/:id/cancel    # Cancel order
```

## 🌐 Exchange Integration

### Binance Futures (USD-M)
- **WebSocket**: `wss://fstream.binance.com`
- **REST API**: `https://fapi.binance.com`
- **Streams**: Ticker, Klines, OrderBook, Trades
- **Documentation**: [Binance Futures API](https://developers.binance.com/docs/derivatives/usds-margined-futures/general-info)

### Supported Markets
- BTCUSDT, ETHUSDT, SOLUSDT
- NEARUSDT, AVAXUSDT, LINKUSDT
- Additional pairs configurable via `TITANIUM_MARKET_SYMBOLS`

## ⚙️ Configuration

### Environment Variables

```bash
# Server
TITANIUM_SERVER_HOST=0.0.0.0
TITANIUM_SERVER_PORT=3000

# Database
TITANIUM_DATABASE_HOST=postgres
TITANIUM_DATABASE_PORT=5432
TITANIUM_DATABASE_USER=titanium
TITANIUM_DATABASE_PASSWORD=your_password
TITANIUM_DATABASE_DBNAME=titanium_db

# Redis
TITANIUM_REDIS_HOST=redis
TITANIUM_REDIS_PORT=6379
TITANIUM_REDIS_PASSWORD=your_redis_password

# Market Data
TITANIUM_MARKET_WEBSOCKET_URL=wss://fstream.binance.com
TITANIUM_MARKET_REST_URL=https://fapi.binance.com
TITANIUM_MARKET_SYMBOLS=BTCUSDT,ETHUSDT,SOLUSDT
```

## 🔒 Security

- API key authentication (planned)
- Rate limiting on all endpoints
- Input validation and sanitization
- SQL injection prevention via GORM
- Environment variable secrets management

## 📊 Monitoring

### Prometheus Metrics
- `titanium_http_requests_total`
- `titanium_http_request_duration_seconds`
- `titanium_websocket_messages_total`
- `titanium_active_bots`
- `titanium_orders_total`

### Grafana Dashboards
Pre-configured dashboards available at `http://localhost:3001`
- Trading Overview
- System Performance
- WebSocket Health

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Binance API](https://developers.binance.com/) - Market data and trading
- [Fiber](https://gofiber.io/) - Fast HTTP framework
- [GORM](https://gorm.io/) - ORM library for Go
- [Vite](https://vitejs.dev/) - Frontend build tool
- [TradingView Lightweight Charts](https://tradingview.github.io/lightweight-charts/) - Charting library

---

**TITANIUM** - Trade with precision. Execute with confidence.
