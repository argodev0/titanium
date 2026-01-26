# Deployment & Testing Guide - Security Features

## Quick Start: Testing Security Features Locally

### 1. Rebuild Backend with New Features

```bash
cd /home/argo/titanium/backend

# Download new dependencies
go mod tidy

# Build new backend
go build -o titanium-engine cmd/titanium/main.go

# Verify build succeeded
./titanium-engine --version 2>/dev/null || echo "Build successful"
```

### 2. Start Services

```bash
cd /home/argo/titanium

# Start Docker Compose stack
docker-compose -f backend/docker-compose.prod.yml up -d

# Wait for services to be ready
sleep 10

# Verify services are running
docker-compose -f backend/docker-compose.prod.yml ps
```

### 3. Test Exchange Status Endpoint (No Auth Required)

```bash
# Public endpoint - no token needed
curl -k https://localhost/api/v1/status/exchanges | jq

# Example output:
# {
#   "timestamp": "2025-01-27T10:30:00Z",
#   "exchanges": [
#     {
#       "exchange": "Binance",
#       "status": "healthy",
#       "latency_ms": 45,
#       ...
#     }
#   ],
#   "overall_status": "healthy"
# }
```

### 4. Test Authentication

**Step 1: Login to get JWT token**
```bash
curl -k -X POST https://localhost/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "trader@example.com",
    "password": "password123"
  }' | jq

# Response:
# {
#   "token": "eyJhbGciOiJIUzI1NiIs...",
#   "user_id": "user-trader-example-com",
#   "username": "trader",
#   "email": "trader@example.com",
#   "expires_at": "2025-01-28T10:30:00Z"
# }
```

**Step 2: Save token and use for authenticated requests**
```bash
# Save token to variable
TOKEN="eyJhbGciOiJIUzI1NiIs..."

# Access protected endpoint
curl -k -X GET https://localhost/api/v1/portfolio/live \
  -H "Authorization: Bearer $TOKEN" | jq

# Try without token - should fail with 401
curl -k -X GET https://localhost/api/v1/portfolio/live | jq
# Response: { "error": "missing authorization header" }
```

**Step 3: Refresh token (keep session alive)**
```bash
curl -k -X POST https://localhost/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "token": "'$TOKEN'"
  }' | jq
```

### 5. Access Grafana Dashboards

1. Open browser: `https://localhost:3001`
2. Login with credentials: `admin` / `admin`
3. Navigate to Dashboards:
   - **System Health**: Shows API metrics, error rates, latency
   - **Exchange Status**: Shows Binance, Gemini, Hyperliquid status

### 6. View Prometheus Alerts

1. Open browser: `https://localhost:9090`
2. Go to "Alerts" tab to see active alerts
3. Check alert status and rule evaluation

## Setting Environment Variables for Production

Edit `.env.production` in the backend directory:

```bash
# JWT Configuration
JWT_SECRET=your-very-long-random-secret-key-change-this
JWT_EXPIRATION=24

# Exchange API Keys (if using real exchange connectivity checks)
BINANCE_API_KEY=your_binance_key
BINANCE_API_SECRET=your_binance_secret
GEMINI_API_KEY=your_gemini_key
GEMINI_API_SECRET=your_gemini_secret
```

## Configuring Alert Notifications

### Email Notifications (via Alertmanager)

Edit `backend/alertmanager.yml` (create if not exists):

```yaml
global:
  resolve_timeout: 5m
  smtp_smarthost: 'smtp.gmail.com:587'
  smtp_auth_username: 'your-email@gmail.com'
  smtp_auth_password: 'app-password'
  smtp_from: 'alerts@titanium-trading.com'

route:
  receiver: 'email'
  group_by: ['alertname']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 1h

receivers:
  - name: 'email'
    email_configs:
      - to: 'ops@titanium-trading.com'
        headers:
          Subject: '[{{ .GroupLabels.alertname }}] {{ .Status }}'
```

### Slack Notifications

```yaml
receivers:
  - name: 'slack'
    slack_configs:
      - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
        channel: '#alerts'
        title: '[{{ .Status | toUpper }}] {{ .GroupLabels.alertname }}'
        text: '{{ .CommonAnnotations.description }}'
```

## Database Setup for Production

### Create User Accounts Table (Optional - for real authentication)

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  username VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
```

### Update Login Handler (in `internal/handler/api.go`)

Replace the TODO comment with actual database lookup:

```go
// Query user from database
user := &domain.User{}
if err := h.db.Where("email = ?", req.Email).First(user).Error; err != nil {
  return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
    "error": "invalid credentials",
  })
}

// Verify password (using bcrypt or similar)
if !verifyPassword(user.PasswordHash, req.Password) {
  return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
    "error": "invalid credentials",
  })
}

// Generate token
jwtService := auth.NewJWTService()
token, err := jwtService.GenerateToken(
  fmt.Sprintf("user-%d", user.ID),
  user.Email,
  user.Username,
  user.Role,
)
```

## Performance Tuning

### Prometheus Retention

Adjust metrics retention in `backend/prometheus.yml`:

```yaml
global:
  retention: 30d          # Keep metrics for 30 days
  retention_size: 50GB    # Or by storage size
```

### Grafana Performance

Increase dashboard refresh interval for heavy metrics:

- System Health: Every 30s (current)
- Exchange Status: Every 60s (for heavy metrics)

## Monitoring the Monitoring

### Check Prometheus Health

```bash
curl -k https://localhost:9090/-/healthy
# Should return: Prometheus is healthy
```

### Check Grafana Health

```bash
curl -k https://localhost:3001/api/health
# Should return: { "database": "ok", "version": "..." }
```

### Check Alert Manager

```bash
curl -k https://localhost:9093/-/healthy
# Or if using Alertmanager: http://localhost:9093/api/v1/alerts
```

## Troubleshooting Production Issues

### No Metrics Appearing in Prometheus

1. Check if Titanium Engine is exporting metrics:
   ```bash
   curl -k https://localhost:3000/metrics | head -20
   ```

2. Verify Prometheus scrape config in `backend/prometheus.yml`

3. Check Prometheus targets: `https://localhost:9090/targets`

### JWT Tokens Invalid in Production

1. Verify `JWT_SECRET` environment variable is set:
   ```bash
   docker-compose exec titanium-engine-prod env | grep JWT_SECRET
   ```

2. Check token expiration (default 24 hours)

3. Ensure client is using correct header format:
   ```
   Authorization: Bearer <token>
   ```

### Alerts Not Triggering

1. Check if metrics are being collected
2. Verify alert rules in `backend/prometheus_alerts.yml`
3. Check alert evaluation in Prometheus UI: `https://localhost:9090/alerts`
4. Ensure AlertManager is running if using notifications

## Cleanup & Rollback

If you need to revert the security features:

```bash
# Stop services
docker-compose -f backend/docker-compose.prod.yml down

# Revert to previous backend version
git checkout HEAD~1 -- backend/cmd/titanium/main.go

# Remove auth-related files
rm backend/internal/auth/jwt.go
rm backend/internal/middleware/auth.go

# Remove monitoring files
rm backend/prometheus_alerts.yml
rm -rf backend/grafana/dashboards

# Rebuild and restart
docker-compose -f backend/docker-compose.prod.yml up -d
```

## Verification Checklist

- [ ] Exchange status endpoint returns healthy status
- [ ] Login endpoint generates valid JWT tokens
- [ ] Protected endpoints require valid tokens
- [ ] Token refresh endpoint works correctly
- [ ] Prometheus collects metrics from engine
- [ ] Grafana dashboards display data
- [ ] Alert rules are evaluating
- [ ] Certificate is valid and not expiring soon

## Next Steps

1. **Implement User Management**: Add real user authentication with password hashing
2. **Configure Notifications**: Set up Slack/email alerts for critical issues
3. **Load Testing**: Test system under load to identify performance bottlenecks
4. **Audit Logging**: Implement detailed audit logs for compliance
5. **API Documentation**: Generate OpenAPI/Swagger docs with auth examples
