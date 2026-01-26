# Titanium Trading - Security Features Quick Reference

## API Endpoints Summary

### Authentication (Public)
```
POST   /api/v1/auth/login           Login to get JWT token
POST   /api/v1/auth/refresh         Refresh existing token
```

### Exchange Monitoring (Public)
```
GET    /api/v1/status/exchanges     Get exchange connectivity status
```

### Health (Public)
```
GET    /api/v1/health               Health check
```

### Protected Endpoints (Require JWT)
```
GET    /api/v1/portfolio/           Get portfolio
GET    /api/v1/portfolio/live       Get live portfolio
GET    /api/v1/market/tickers       Get market tickers
POST   /api/v1/strategies/          Create strategy
GET    /api/v1/strategies/:id       Get strategy
POST   /api/v1/bots/                Create bot
GET    /api/v1/bots/                Get bots
POST   /api/v1/bots/:id/start       Start bot
POST   /api/v1/bots/:id/stop        Stop bot
```

## Common API Calls

### 1. Login
```bash
curl -X POST https://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'

# Response: { "token": "...", "user_id": "...", "expires_at": "..." }
```

### 2. Use Token (Protected Endpoint)
```bash
TOKEN="eyJhbGciOiJIUzI1NiIs..."

curl -X GET https://localhost/api/v1/portfolio/live \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Refresh Token
```bash
curl -X POST https://localhost/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"token": "'$TOKEN'"}'
```

### 4. Check Exchange Status
```bash
# No auth required
curl https://localhost/api/v1/status/exchanges | jq
```

## Environment Variables

### JWT Configuration
```env
JWT_SECRET=your-secret-key-here          # Change in production!
JWT_EXPIRATION=24                        # Hours
```

### Exchange API Keys
```env
BINANCE_API_KEY=xxx
BINANCE_API_SECRET=xxx
GEMINI_API_KEY=xxx
GEMINI_API_SECRET=xxx
HYPERLIQUID_API_KEY=xxx                 # Optional
```

## Monitoring & Dashboards

### Grafana Dashboards
- **System Health**: `https://localhost:3001/d/titanium-system-health`
- **Exchange Status**: `https://localhost:3001/d/titanium-exchange-status`
- **Login**: admin / admin

### Prometheus
- **Targets**: `https://localhost:9090/targets`
- **Alerts**: `https://localhost:9090/alerts`
- **Metrics**: `https://localhost:9090/graph`

## Exchange Status Response

```json
{
  "timestamp": "2025-01-27T10:30:00Z",
  "overall_status": "healthy",
  "message": "All exchanges healthy",
  "exchanges": [
    {
      "exchange": "Binance",
      "status": "healthy",           // healthy|degraded|down
      "latency_ms": 45,              // API response time
      "tests_passed": 3,             // Number of tests passed
      "tests_failed": 0              // Number of tests failed
    },
    // ... Gemini, Hyperliquid
  ]
}
```

## Error Responses

### Missing Authorization
```json
{ "error": "missing authorization header" }
```

### Invalid Token
```json
{ "error": "invalid token: token expired" }
```

### Invalid Credentials
```json
{ "error": "invalid credentials" }
```

## Code Snippets

### JavaScript Frontend
```javascript
// Login
const loginResponse = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});

const { token } = await loginResponse.json();
localStorage.setItem('auth_token', token);

// Protected API call
const portfolioResponse = await fetch('/api/v1/portfolio/live', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
  }
});

// Refresh token
const refreshResponse = await fetch('/api/v1/auth/refresh', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: localStorage.getItem('auth_token') })
});
```

### Go Backend Handler
```go
// Get JWT from context (after auth middleware)
claims := c.Locals("claims").(*auth.Claims)
userID := claims.UserID
email := claims.Email
role := claims.Role

// Check role (example)
if role != "admin" {
  return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
    "error": "insufficient permissions",
  })
}
```

## Troubleshooting Quick Checks

### Test Exchange Status
```bash
curl -k https://localhost/api/v1/status/exchanges
# Should show exchange connectivity status
```

### Test Authentication
```bash
# Get token
TOKEN=$(curl -s -X POST https://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"test"}' | jq -r '.token')

# Use token
curl -H "Authorization: Bearer $TOKEN" https://localhost/api/v1/portfolio/live
```

### Check Service Logs
```bash
# Docker logs
docker-compose -f backend/docker-compose.prod.yml logs titanium-engine-prod

# Check specific error
docker-compose -f backend/docker-compose.prod.yml logs titanium-engine-prod | grep ERROR
```

### Verify Metrics
```bash
# Check if engine is exporting metrics
curl https://localhost:3000/metrics | head -20

# Check Prometheus scrape status
curl https://localhost:9090/api/v1/targets
```

## Alert Rules Overview

| Alert | Condition | Severity |
|-------|-----------|----------|
| ServiceDown | Engine unavailable >1min | Critical |
| HighErrorRate | 5xx errors >5% | Warning |
| HighLatency | P95 latency >1s | Warning |
| ExchangeDown | Exchange API failure >1min | Warning |
| AllExchangesDown | All exchanges unreachable | Critical |
| DatabaseDown | PostgreSQL unavailable >1min | Critical |
| CertExpiringWarning | Cert expires in <30 days | Warning |
| CertExpiringSoon | Cert expires in <7 days | Critical |

## File Locations

### Backend Services
- JWT Service: `backend/internal/auth/jwt.go`
- Auth Middleware: `backend/internal/middleware/auth.go`
- Exchange Status: `backend/internal/service/exchange_status.go`

### Configuration
- Prometheus: `backend/prometheus.yml`
- Alert Rules: `backend/prometheus_alerts.yml`

### Dashboards
- System Health: `backend/grafana/dashboards/system-health.json`
- Exchange Status: `backend/grafana/dashboards/exchange-status.json`

### Documentation
- Full Guide: `SECURITY_HARDENING.md`
- Deployment: `DEPLOYMENT_GUIDE.md`
- Summary: `IMPLEMENTATION_SUMMARY.md`

## Important Commands

```bash
# Build backend
cd backend && go build -o titanium-engine cmd/titanium/main.go

# Download dependencies
go mod tidy

# Run tests (if configured)
go test ./...

# Start services
docker-compose -f backend/docker-compose.prod.yml up -d

# Stop services
docker-compose -f backend/docker-compose.prod.yml down

# Rebuild containers
docker-compose -f backend/docker-compose.prod.yml build

# View logs
docker-compose -f backend/docker-compose.prod.yml logs -f titanium-engine-prod

# Exec command in container
docker-compose -f backend/docker-compose.prod.yml exec titanium-engine-prod bash
```

## Production Checklist

- [ ] Changed `JWT_SECRET` to secure random value
- [ ] Set up SSL certificates (Let's Encrypt recommended)
- [ ] Configured alert notifications (email/Slack)
- [ ] Implemented user authentication with password hashing
- [ ] Verified exchange API connectivity
- [ ] Set up Prometheus data retention policy
- [ ] Configured database backups
- [ ] Enabled audit logging
- [ ] Tested disaster recovery
- [ ] Documented runbook for on-call engineers

## Support & Resources

- **API Docs**: See `SECURITY_HARDENING.md`
- **Deployment Help**: See `DEPLOYMENT_GUIDE.md`
- **Implementation Details**: See `IMPLEMENTATION_SUMMARY.md`
- **Prometheus Docs**: https://prometheus.io/docs
- **Grafana Docs**: https://grafana.com/docs
- **JWT Spec**: https://tools.ietf.org/html/rfc7519
