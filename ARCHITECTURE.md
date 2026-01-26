# Titanium Trading - Security Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Client Applications                         │
│                    (Web Browser / Mobile App)                        │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             │ HTTPS/TLS
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      NGINX Reverse Proxy                             │
│                      (Port 443 - HTTPS)                              │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │ • SSL/TLS Termination (RSA-4096)                              │ │
│  │ • Security Headers (HSTS, CSP, X-Content-Type-Options)        │ │
│  │ • API Route Forwarding (/api → :3000)                         │ │
│  │ • WebSocket Upgrade Support (/ws)                             │ │
│  │ • Static Content Serving (React SPA)                          │ │
│  └────────────────────────────────────────────────────────────────┘ │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼ (Internal)
┌─────────────────────────────────────────────────────────────────────┐
│                    Fiber Web Framework                               │
│                    (Go Backend - Port 3000)                          │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    Middleware Stack                          │    │
│  │  ┌────────────────────────────────────────────────────────┐ │    │
│  │  │ 1. CORS Middleware                                     │ │    │
│  │  │ 2. Logger Middleware                                   │ │    │
│  │  │ 3. Auth Middleware (JWT Validation) ◄─────────┐        │ │    │
│  │  │    - Extract Bearer token                      │        │ │    │
│  │  │    - Validate JWT signature                    │        │ │    │
│  │  │    - Check token expiration                    │        │ │    │
│  │  │    - Extract user claims                       │        │ │    │
│  │  │    - Store in context for handlers             │        │ │    │
│  │  └────────────────────────────────────────────────┼────────┘ │    │
│  └─────────────────────────────────────────────────────┼───────────┘    │
│                                                        │                 │
│  ┌─────────────────────────────────────────────────────▼──────────────┐ │
│  │                    API Handlers                                      │ │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │ │
│  │  │  Auth Handlers   │  │  Portfolio       │  │  Strategy        │  │ │
│  │  │  • Login         │  │  • Get Live      │  │  • Create        │  │ │
│  │  │  • Refresh Token │  │  • Get Portfolio │  │  • Get by ID     │  │ │
│  │  │                  │  │                  │  │  • Backtest      │  │ │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────┘  │ │
│  │  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │ │
│  │  │  Market Data     │  │  Status Handlers │  │  Bot Handlers    │  │ │
│  │  │  • Get Tickers   │  │  • Health Check  │  │  • Create        │  │ │
│  │  │  • Streaming     │  │  • Exchange      │  │  • Get           │  │ │
│  │  │                  │  │    Status        │  │  • Start/Stop    │  │ │
│  │  └──────────────────┘  └──────────────────┘  └──────────────────┘  │ │
│  └──────────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                    Services Layer                                 │ │
│  │  ┌──────────────────────┐  ┌──────────────────────────────────┐  │ │
│  │  │ JWT Auth Service     │  │ Exchange Status Service          │  │ │
│  │  │ • GenerateToken()    │  │ • CheckBinance()                 │  │ │
│  │  │ • ValidateToken()    │  │ • CheckGemini()                  │  │ │
│  │  │ • RefreshToken()     │  │ • CheckHyperliquid()             │  │ │
│  │  │ • ExtractUserID()    │  │ • CheckAll()                     │  │ │
│  │  └──────────────────────┘  │ • GetExchangeHistory()           │  │ │
│  │                             └──────────────────────────────────┘  │ │
│  │  ┌──────────────────────┐  ┌──────────────────────────────────┐  │ │
│  │  │ Live Portfolio Svc   │  │ Market Data Service              │  │ │
│  │  │ • FetchLivePortfolio │  │ • FetchMarketTickers()           │  │ │
│  │  │ • FetchBinance()     │  │ • FetchGemini()                  │  │ │
│  │  │ • FetchGemini()      │  │ • FetchHyperliquid()             │  │ │
│  │  │ • ResolveUSDPrice()  │  └──────────────────────────────────┘  │ │
│  │  └──────────────────────┘                                         │ │
│  │                                                                    │ │
│  │  ┌──────────────────────┐  ┌──────────────────────────────────┐  │ │
│  │  │ Database Service     │  │ Strategy Engine Service          │  │ │
│  │  │ • Connect()          │  │ • Execute()                      │  │ │
│  │  │ • Migrate()          │  │ • Backtest()                     │  │ │
│  │  │ • Close()            │  │ • Event Processing               │  │ │
│  │  └──────────────────────┘  └──────────────────────────────────┘  │ │
│  └──────────────────────────────────────────────────────────────────┘ │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐ │
│  │                    Data Access Layer                              │ │
│  │  ┌──────────────────┐  ┌──────────────────────────────────────┐  │ │
│  │  │ PostgreSQL DB    │  │ Redis Cache                          │  │ │
│  │  │ • Users          │  │ • Ticker Cache                       │  │ │
│  │  │ • Portfolios     │  │ • Session Cache                      │  │ │
│  │  │ • Strategies     │  │ • Rate Limit Counters                │  │ │
│  │  │ • Bots           │  │ • Market Data Cache                  │  │ │
│  │  │ • Orders         │  │                                      │  │ │
│  │  └──────────────────┘  └──────────────────────────────────────┘  │ │
│  └──────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      External Services                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  Binance API │  │  Gemini API  │  │  Hyperliquid API         │  │
│  │ - Balances   │  │ - Balances   │  │ - Market Data            │  │
│  │ - Tickers    │  │ - Tickers    │  │ - Balances               │  │
│  │ - Account    │  │ - Account    │  │ - Account                │  │
│  └──────────────┘  └──────────────┘  └──────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                      Monitoring Stack                               │
│  ┌───────────────────┐  ┌────────────────────┐  ┌──────────────┐   │
│  │   Prometheus      │  │     Grafana        │  │   AlertMgr   │   │
│  │  • Scrapes :3000  │  │  • Dashboards      │  │ • Routes     │   │
│  │  • Alert Rules    │  │  • Visualization   │  │ • Notifications│  │
│  │  • Time Series DB │  │  • User Mgmt       │  │              │   │
│  └───────────────────┘  └────────────────────┘  └──────────────┘   │
│       (Port 9090)            (Port 3001)         (Port 9093)        │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow - Authentication

```
┌─────────────────────────────────────────────────────────┐
│  1. User Submits Credentials (email, password)          │
└────────────────────┬────────────────────────────────────┘
                     │ POST /api/v1/auth/login
                     ▼
         ┌───────────────────────────┐
         │  API Handler: Login()      │
         │                           │
         │ 1. Validate input         │
         │ 2. Check credentials      │
         │ 3. Create JWT Claims      │
         └───────────┬───────────────┘
                     │
                     ▼
         ┌───────────────────────────┐
         │  JWT Service              │
         │  GenerateToken()          │
         │                           │
         │ 1. Create Claims object   │
         │ 2. Set expiration         │
         │ 3. Sign with HS256        │
         └───────────┬───────────────┘
                     │
                     ▼
    ┌────────────────────────────────┐
    │  Return JWT Token to Client    │
    │  {                             │
    │    "token": "eyJ...",          │
    │    "expires_at": "2025-01-28"  │
    │  }                             │
    └────────────────────────────────┘

┌────────────────────────────────────────────────────────┐
│  2. Client Calls Protected Endpoint                    │
│     Authorization: Bearer <token>                      │
└────────────────────┬─────────────────────────────────┘
                     │
                     ▼
    ┌────────────────────────────────┐
    │  Auth Middleware               │
    │                                │
    │ 1. Extract token from header   │
    │ 2. Validate format             │
    │ 3. Parse JWT                   │
    │ 4. Verify signature            │
    │ 5. Check expiration            │
    └───────────┬────────────────────┘
                │
        ┌───────┴────────┐
        │                │
        ▼                ▼
    ✅ Valid        ❌ Invalid
        │            │
        │            ▼
        │       Return 401
        │       "invalid token"
        │
        ▼
    Store claims in context
    • user_id
    • email
    • username
    • role
        │
        ▼
    ┌────────────────────────────────┐
    │  Handler Function              │
    │  Access c.Locals("user_id")    │
    │  Process request               │
    │  Return response               │
    └────────────────────────────────┘
```

## Data Flow - Exchange Status Check

```
┌────────────────────────────────────────────┐
│  Client: GET /api/v1/status/exchanges      │
│  (No authentication required)               │
└────────────────────┬───────────────────────┘
                     │
                     ▼
    ┌────────────────────────────────┐
    │  Handler: GetExchangeStatus()   │
    │                                │
    │ 1. Create StatusService()      │
    │ 2. Call CheckAll()             │
    └───────────┬────────────────────┘
                │
    ┌───────────┴─────────────────────────────────┐
    │                                             │
    ▼                                             ▼
┌─────────────────────┐            ┌──────────────────────┐
│  CheckBinance()     │            │  CheckGemini()       │
├─────────────────────┤            ├──────────────────────┤
│ Test 1: Ping API    │            │ Test 1: Get Ticker   │
│ GET /api/v3/ping    │            │ GET /v1/pubticker/.. │
│                     │            │                      │
│ Test 2: Get Time    │            │ Test 2: Get Symbols  │
│ GET /api/v3/time    │            │ GET /v1/symbols      │
│                     │            │                      │
│ Test 3: Account     │            │ Test 3: Account      │
│ GET /api/v3/account │            │ POST /v1/balances    │
│ (HMAC-SHA256)       │            │ (HMAC-SHA512)        │
│                     │            │                      │
│ Result: ✅ Healthy  │            │ Result: ✅ Healthy   │
│ Latency: 45ms       │            │ Latency: 52ms        │
│ Tests: 3/3 passed   │            │ Tests: 3/3 passed    │
└─────────────────────┘            └──────────────────────┘
    │                                         │
    └────────────────┬────────────────────────┘
                     │
    ┌────────────────┴────────────────┐
    │                                 │
    ▼                                 ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│  CheckHyperliquid()      │  │  Aggregate Results       │
├──────────────────────────┤  ├──────────────────────────┤
│ Test 1: Market Data      │  │ For each exchange:       │
│ POST /info               │  │ • Status (healthy/...)   │
│ {"type":"allMids"}       │  │ • Latency                │
│                          │  │ • Tests passed/failed    │
│ Test 2: Format Check     │  │                          │
│ Parse JSON response      │  │ Overall status:          │
│                          │  │ • All healthy? → healthy │
│ Test 3: Account          │  │ • 1+ down? → degraded    │
│ POST /info               │  │ • 2+ down? → down        │
│ (if key available)       │  │                          │
│                          │  │ Return JSON response     │
│ Result: ✅ Healthy       │  │                          │
│ Latency: 38ms            │  │ Include timestamp        │
│ Tests: 2/3 passed        │  │                          │
└──────────────────────────┘  └──────────────────────────┘
```

## JWT Token Structure

```
┌──────────────────────────────────────────────────────┐
│  JWT Token: eyJhbGciOiJIUzI1NiI...                  │
├──────────────────────────────────────────────────────┤
│                                                      │
│  HEADER (Base64)                                     │
│  {                                                   │
│    "alg": "HS256",                                   │
│    "typ": "JWT"                                      │
│  }                                                   │
│                                                      │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ │
│                                                      │
│  PAYLOAD (Base64)                                    │
│  {                                                   │
│    "user_id": "user-trader-example-com",            │
│    "email": "trader@example.com",                    │
│    "username": "trader",                             │
│    "role": "user",                                   │
│    "exp": 1737972600,    (expiration timestamp)     │
│    "iat": 1737886200,    (issued at timestamp)      │
│    "nbf": 1737886200,    (not before timestamp)     │
│    "iss": "titanium-trading"                        │
│  }                                                   │
│                                                      │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ │
│                                                      │
│  SIGNATURE (HMAC-SHA256)                            │
│  HMACSHA256(                                         │
│    base64url(header) + "." +                         │
│    base64url(payload),                               │
│    secret_key                                        │
│  )                                                   │
│                                                      │
│  Used to verify:                                     │
│  • Token integrity (not modified)                    │
│  • Token authenticity (signed by server)             │
│                                                      │
└──────────────────────────────────────────────────────┘
```

## Security Layers

```
Layer 1: Network Security
├─ HTTPS/TLS (Port 443)
├─ Certificate validation (RSA-4096)
├─ Security headers
│  ├─ HSTS (force HTTPS)
│  ├─ X-Content-Type-Options (prevent MIME sniffing)
│  ├─ X-Frame-Options (prevent clickjacking)
│  └─ X-XSS-Protection (prevent XSS)
└─ CORS policy

Layer 2: Authentication
├─ JWT token generation
├─ HMAC-SHA256 signing
├─ Token validation on every request
├─ Expiration checking
├─ Claims verification
└─ User context extraction

Layer 3: Authorization
├─ Role-based access control (RBAC)
├─ Middleware enforcement
├─ Handler-level checks
└─ Resource-level validation

Layer 4: Application Security
├─ Input validation
├─ Error handling
├─ Logging and audit trails
├─ Rate limiting (optional)
└─ SQL injection prevention (GORM)

Layer 5: Infrastructure Security
├─ Database access control
├─ Redis authentication
├─ Environment variable secrets
├─ Container security
└─ Network isolation (Docker)

Layer 6: Monitoring & Alerting
├─ Prometheus metrics
├─ Alert rules
├─ Grafana dashboards
├─ Certificate expiry monitoring
└─ Exchange connectivity alerts
```

## Alert Rules Flow

```
┌──────────────────────────────────────────┐
│  Prometheus collects metrics from:        │
│  • Titanium Engine (:3000/metrics)        │
│  • Redis                                  │
│  • PostgreSQL                             │
│  • Grafana                                │
└───────────────────┬──────────────────────┘
                    │ Every 15 seconds
                    ▼
┌──────────────────────────────────────────┐
│  Prometheus evaluates alert rules        │
│  (from prometheus_alerts.yml)             │
│                                          │
│  Examples:                                │
│  • HighErrorRate > 5% for 5min?          │
│  • ServiceDown for > 1min?               │
│  • BinanceAPIDown > 2min?                │
└───────────────────┬──────────────────────┘
                    │
        ┌───────────┴──────────────┐
        │                          │
        ▼                          ▼
    ✅ Alert Fires            ❌ Condition Met
        │                          │
        ▼                          ▼
    ┌─────────────────────┐  ┌──────────────┐
    │  Alertmanager       │  │  Alert goes  │
    │                     │  │  back to INACTIVE
    │ 1. Group alert      │  │              │
    │ 2. Deduplicate      │  └──────────────┘
    │ 3. Route to channel │
    │    (email, Slack)   │
    │ 4. Send notif       │
    └─────────────────────┘
            │
            ▼
    ┌──────────────────────┐
    │  Notification Sent   │
    │  to on-call team     │
    └──────────────────────┘

Also displayed in:
• Prometheus Alerts UI (:9090/alerts)
• Grafana Alert Notifications
• Grafana Dashboards (visual indicators)
```

## Monitoring Dashboard Architecture

```
┌────────────────────────────────────────────────┐
│  Grafana (Port 3001)                           │
├────────────────────────────────────────────────┤
│                                                │
│  ┌──────────────────────────────────────────┐ │
│  │  Dashboard: System Health                │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 1: API Request Rate          │  │ │
│  │  │ Query: rate(http_requests_total...) │  │ │
│  │  │ Chart Type: Time Series              │  │ │
│  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 2: Error Rate (5xx)          │  │ │
│  │  │ Query: errors/total_requests        │  │ │
│  │  │ Chart Type: Time Series              │  │ │
│  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 3: Latency Percentiles       │  │ │
│  │  │ Query: histogram_quantile(...)      │  │ │
│  │  │ Chart Type: Time Series              │  │ │
│  │  └────────────────────────────────────┘  │ │
│  └──────────────────────────────────────────┘ │
│                                                │
│  ┌──────────────────────────────────────────┐ │
│  │  Dashboard: Exchange Status              │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 1: Binance Status            │  │ │
│  │  │ Type: Gauge (green=healthy)        │  │ │
│  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 2: Gemini Status             │  │ │
│  │  │ Type: Gauge (green=healthy)        │  │ │
│  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 3: Hyperliquid Status        │  │ │
│  │  │ Type: Gauge (green=healthy)        │  │ │
│  │  └────────────────────────────────────┘  │ │
│  │  ┌────────────────────────────────────┐  │ │
│  │  │ Panel 4: Exchange Latency Trends   │  │ │
│  │  │ Query: titanium_exchange_latency.. │  │ │
│  │  │ Chart Type: Time Series              │  │ │
│  │  └────────────────────────────────────┘  │ │
│  └──────────────────────────────────────────┘ │
│                                                │
└────────────────────────────────────────────────┘
         │
         │ Queries
         ▼
┌────────────────────────────────────┐
│  Prometheus (Port 9090)            │
│  • Metrics database                │
│  • Alert rule evaluation           │
│  • Time series storage             │
│  • Data retention: 15 days         │
└────────────────────────────────────┘
         │
         │ Scrapes
         ▼
┌─────────────────────────────────────────────┐
│  Metrics Sources                            │
├─────────────────────────────────────────────┤
│ • Titanium Engine (Fiber metrics)           │
│ • Redis (memory, ops/sec)                   │
│ • PostgreSQL (connections, queries)         │
│ • Prometheus (self-monitoring)              │
│ • Grafana (Grafana metrics)                 │
└─────────────────────────────────────────────┘
```

This architecture provides:
- **Defense in depth**: Multiple security layers
- **High availability**: Distributed monitoring
- **Fast incident response**: Real-time alerts
- **Compliance**: Audit trails and logging
- **Observability**: Comprehensive metrics
