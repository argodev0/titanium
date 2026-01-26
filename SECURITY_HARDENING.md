# Titanium Trading - Security Hardening Guide

This document covers the three major security features added to the Titanium Trading platform:

1. **Exchange Status Debugger** - Real-time connectivity monitoring for all exchanges
2. **API Authentication/Authorization** - JWT-based token authentication and role-based access control
3. **Monitoring Alerts & Dashboards** - Prometheus alerts and Grafana dashboards for production observability

## 1. Exchange Status Debugger

### Overview
The exchange status debugger provides real-time diagnostics for Binance, Gemini, and Hyperliquid API connectivity.

### Endpoint
```
GET /api/v1/status/exchanges
```

### Response Example
```json
{
  "timestamp": "2025-01-27T10:30:00Z",
  "exchanges": [
    {
      "exchange": "Binance",
      "status": "healthy",
      "message": "All tests passed (latency: 45ms)",
      "latency_ms": 45,
      "last_check": "2025-01-27T10:30:00Z",
      "tests_passed": 3,
      "tests_failed": 0
    },
    {
      "exchange": "Gemini",
      "status": "healthy",
      "message": "All tests passed (latency: 52ms)",
      "latency_ms": 52,
      "last_check": "2025-01-27T10:30:00Z",
      "tests_passed": 3,
      "tests_failed": 0
    },
    {
      "exchange": "Hyperliquid",
      "status": "healthy",
      "message": "All tests passed (latency: 38ms)",
      "latency_ms": 38,
      "last_check": "2025-01-27T10:30:00Z",
      "tests_passed": 2,
      "tests_failed": 0
    }
  ],
  "overall_status": "healthy",
  "message": "All exchanges healthy"
}
```

### Status Values
- **healthy**: All connectivity tests passed
- **degraded**: Some tests failed but exchange is partially operational
- **down**: Exchange is unreachable

### Tests Performed

**Binance:**
1. Ping API endpoint
2. Get server time
3. Verify account access (if API keys configured)

**Gemini:**
1. Get ticker data (BTC/USD)
2. Get available symbols
3. Verify account access (if API keys configured)

**Hyperliquid:**
1. Get market data (allMids)
2. Verify JSON response format
3. Verify account access (if API key configured)

## 2. API Authentication & Authorization

### Overview
The Titanium Trading API now requires JWT (JSON Web Token) authentication for all endpoints except public ones.

### Public Endpoints (No Auth Required)
```
POST   /api/v1/auth/login          - User login
POST   /api/v1/auth/refresh        - Refresh token
GET    /api/v1/health              - Health check
GET    /api/v1/status/exchanges    - Exchange status
```

### Protected Endpoints (Auth Required)
All other endpoints require a valid JWT token in the `Authorization` header.

### Login

**Request:**
```bash
curl -X POST https://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user_id": "user-user-example-com",
  "username": "user",
  "email": "user@example.com",
  "expires_at": "2025-01-28T10:30:00Z"
}
```

### Using the Token

Include the token in the `Authorization` header with `Bearer` prefix:

```bash
curl -X GET https://localhost/api/v1/portfolio/live \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Token Refresh

**Request:**
```bash
curl -X POST https://localhost/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_at": "2025-01-28T10:30:00Z"
}
```

### Environment Variables

Configure JWT settings via environment variables:

```env
# JWT configuration (optional)
JWT_SECRET=your-secret-key-here        # Default: titanium-trading-secret-key-change-in-production
JWT_EXPIRATION=24                       # Token expiration in hours (default: 24)
```

### JWT Claims

Each token contains the following claims:

```json
{
  "user_id": "user-email-domain-com",
  "email": "user@example.com",
  "username": "user",
  "role": "user",
  "exp": 1737972600,          // Expiration time
  "iat": 1737886200,          // Issued at
  "nbf": 1737886200,          // Not before
  "iss": "titanium-trading"   // Issuer
}
```

### Error Responses

**Missing Authorization Header:**
```json
{
  "error": "missing authorization header"
}
```

**Invalid Token:**
```json
{
  "error": "invalid token: token expired"
}
```

**Invalid Header Format:**
```json
{
  "error": "invalid authorization header format"
}
```

## 3. Monitoring Alerts & Dashboards

### Prometheus Configuration

Prometheus is configured to scrape metrics from:
- Titanium Trading Engine (`:3000/metrics`)
- Redis cache
- PostgreSQL database
- Grafana dashboards

**Configuration file:** `backend/prometheus.yml`

### Alert Rules

Alert rules are defined in `backend/prometheus_alerts.yml`. Currently configured alerts include:

#### Service Health Alerts
- **ServiceDown**: Engine is unreachable for > 1 minute
- **HighErrorRate**: Error rate > 5% for > 5 minutes
- **HighLatency**: 95th percentile latency > 1 second

#### Exchange Alerts
- **BinanceAPIDown**: Binance connectivity failures
- **GeminiAPIDown**: Gemini connectivity failures
- **HyperliquidAPIDown**: Hyperliquid connectivity failures
- **AllExchangesDown**: All exchanges unreachable (CRITICAL)

#### Database Alerts
- **DatabaseDown**: PostgreSQL unreachable
- **DatabaseConnections**: Connection pool > 80% usage
- **DatabaseSlowQueries**: Average query time > 1 second

#### Cache Alerts
- **RedisDown**: Redis unreachable
- **RedisMemoryUsage**: Memory usage > 90%

#### Certificate Alerts
- **CertificateExpiringWarning**: < 30 days until expiry
- **CertificateExpiringSoon**: < 7 days until expiry (CRITICAL)

#### Resource Alerts
- **HighCPUUsage**: CPU > 80% for > 10 minutes
- **HighMemoryUsage**: Memory > 800MB for > 10 minutes
- **ServerRestartDetected**: Server restart detected

### Grafana Dashboards

Two pre-configured dashboards are available:

#### 1. System Health Dashboard
**URL:** `http://localhost:3001/d/titanium-system-health`

Displays:
- API request rate
- Error rate (5xx responses)
- Latency percentiles (P95, P99)
- Memory usage gauge
- Server uptime

#### 2. Exchange Status Dashboard
**URL:** `http://localhost:3001/d/titanium-exchange-status`

Displays:
- Binance connectivity status
- Gemini connectivity status
- Hyperliquid connectivity status
- Exchange API latency trends
- Exchange check failure rate
- Portfolio update frequency

### Accessing Grafana

1. Navigate to `https://localhost:3001`
2. Default credentials:
   - **Username:** admin
   - **Password:** admin (change in production!)

### Adding Custom Alerts

To add custom alert rules, edit `backend/prometheus_alerts.yml`:

```yaml
groups:
  - name: custom_alerts
    interval: 30s
    rules:
      - alert: MyCustomAlert
        expr: some_metric > 100
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "My custom alert"
          description: "Alert triggered when metric exceeds 100"
```

### Exporting Metrics

To export metrics for analysis:

```bash
# Export raw metrics
curl -s https://localhost:9090/api/v1/query?query=up | jq

# Export time series data
curl -s 'https://localhost:9090/api/v1/query_range?query=rate(http_requests_total[5m])&start=2025-01-27T00:00:00Z&end=2025-01-27T23:59:59Z&step=60s'
```

## Integration with Frontend

The frontend has been updated to automatically send JWT tokens with all requests:

```javascript
// Token is stored in localStorage after login
const token = localStorage.getItem('auth_token');

// All API requests include the token
const response = await fetch('/api/v1/portfolio/live', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

## Security Best Practices

### 1. JWT Secret Management
- Change `JWT_SECRET` in production to a strong random value
- Use a secrets management system (HashiCorp Vault, AWS Secrets Manager, etc.)
- Rotate secrets periodically

### 2. Certificate Management
- The platform uses self-signed certificates by default
- For production, obtain certificates from Let's Encrypt or a CA
- Use the `setup-ssl.sh` script to automate certificate setup

### 3. API Rate Limiting
- Consider adding rate limiting middleware to prevent abuse
- Example: 100 requests per minute per IP address

### 4. Database Security
- Enable PostgreSQL SSL connections
- Use strong passwords for database users
- Restrict network access to the database

### 5. Monitoring
- Regularly review Grafana dashboards for anomalies
- Set up alert notifications (email, Slack, PagerDuty)
- Keep logs for audit trails

## Troubleshooting

### Exchange Status Shows "Down"

1. Check internet connectivity
2. Verify API keys are correctly set in `.env`:
   ```env
   BINANCE_API_KEY=your_key
   BINANCE_API_SECRET=your_secret
   GEMINI_API_KEY=your_key
   GEMINI_API_SECRET=your_secret
   ```
3. Check if exchange APIs are experiencing outages
4. Review server logs: `docker-compose logs titanium-engine-prod`

### JWT Token Invalid

1. Ensure token was recently generated (not expired)
2. Verify `JWT_SECRET` environment variable matches between login and API requests
3. Check that Authorization header is correctly formatted: `Bearer <token>`

### High Error Rate in Alerts

1. Check server logs for detailed error information
2. Verify all required environment variables are set
3. Check database connectivity
4. Review Prometheus metrics for specific endpoint failures

## Deployment

After making changes, rebuild and redeploy:

```bash
# Build backend
cd backend
go build -o titanium-engine cmd/titanium/main.go

# Rebuild Docker image
docker-compose -f docker-compose.prod.yml build

# Restart services
docker-compose -f docker-compose.prod.yml restart
```

## Files Modified/Added

### Backend
- `internal/service/exchange_status.go` - Exchange status checker service
- `internal/auth/jwt.go` - JWT token management
- `internal/middleware/auth.go` - Authentication middleware
- `internal/handler/api.go` - Login/refresh endpoints
- `cmd/titanium/main.go` - Route setup with auth middleware
- `go.mod` - Added golang-jwt/jwt/v5 dependency

### Configuration
- `prometheus_alerts.yml` - Alert rules
- `alert_rules.yml` - Prometheus configuration

### Dashboards
- `grafana/dashboards/system-health.json` - System metrics dashboard
- `grafana/dashboards/exchange-status.json` - Exchange monitoring dashboard

## Next Steps

1. **User Management**: Implement proper user authentication with password hashing
2. **API Keys**: Add support for API key authentication for service-to-service communication
3. **Audit Logging**: Log all authenticated API requests for compliance
4. **Rate Limiting**: Implement rate limiting to prevent abuse
5. **Alert Notifications**: Configure alert notifications (email, Slack, webhook)
