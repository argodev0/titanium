# Troubleshooting Guide

Common issues and solutions for the TITANIUM trading platform.

---

## Quick Diagnostics

Run these commands to get system status:

```bash
# Check all container status
docker compose ps

# Check engine health
curl http://localhost:3000/api/v1/health

# Check detailed debug info
curl http://localhost:3000/api/v1/debug | jq

# View recent logs
docker logs titanium-engine --tail 100
```

---

## Container Issues

### Container Won't Start

**Symptoms**: Container status shows "Restarting" or "Exited"

**Diagnosis**:
```bash
docker logs titanium-engine
docker inspect titanium-engine | jq '.[0].State'
```

**Common Causes & Solutions**:

1. **Port already in use**
   ```bash
   # Find process using port
   sudo lsof -i :3000
   
   # Kill process or change port in docker-compose.yml
   ```

2. **Database not ready**
   ```bash
   # Check postgres health
   docker logs titanium-postgres
   docker exec titanium-postgres pg_isready -U titanium
   ```

3. **Missing environment variables**
   ```bash
   # Verify .env file exists
   ls -la backend/.env
   
   # Check docker-compose environment
   docker compose config
   ```

### Container Runs Out of Memory

**Symptoms**: Container killed with OOM

**Solution**:
```yaml
# Increase memory limit in docker-compose.yml
deploy:
  resources:
    limits:
      memory: 4G
```

---

## Database Issues

### Connection Refused

**Symptoms**: `connection refused` or `no such host`

**Diagnosis**:
```bash
docker compose ps postgres
docker logs titanium-postgres
```

**Solutions**:

1. **PostgreSQL not running**
   ```bash
   docker compose up -d postgres
   ```

2. **Wrong host configuration**
   - Inside Docker: use `postgres` as host
   - Outside Docker: use `localhost` as host

3. **Check network**
   ```bash
   docker network inspect titanium-network
   ```

### Authentication Failed

**Symptoms**: `password authentication failed`

**Solutions**:
```bash
# Verify credentials
docker exec titanium-postgres psql -U titanium -d titanium_db -c "SELECT 1"

# Reset if needed (WARNING: destroys data)
docker compose down -v
docker compose up -d
```

### Database Migrations Failed

**Symptoms**: `relation does not exist` errors

**Solutions**:
```bash
# Check migration status
docker logs titanium-engine | grep -i migration

# Manually run migrations
docker exec titanium-engine /app/titanium migrate
```

---

## Redis Issues

### Connection Refused

**Diagnosis**:
```bash
docker compose ps redis
docker exec titanium-redis redis-cli -a titanium_redis_pass_2026 PING
```

**Solutions**:

1. **Redis not running**
   ```bash
   docker compose up -d redis
   ```

2. **Wrong password**
   - Check `TITANIUM_REDIS_PASSWORD` in environment
   - Check `requirepass` in redis command

### Memory Full

**Symptoms**: `OOM command not allowed`

**Solutions**:
```bash
# Check memory usage
docker exec titanium-redis redis-cli -a $REDIS_PASSWORD INFO memory

# Clear cache
docker exec titanium-redis redis-cli -a $REDIS_PASSWORD FLUSHDB
```

---

## WebSocket Issues

### Cannot Connect to Binance

**Symptoms**: `failed to connect to WebSocket` in logs

**Diagnosis**:
```bash
docker logs titanium-engine 2>&1 | grep -E "WS_DEBUG|websocket|connect"
```

**Common Causes & Solutions**:

1. **Network issues**
   ```bash
   # Test connectivity from container
   docker exec titanium-engine wget -q -O- https://fstream.binance.com 2>&1 | head
   ```

2. **Wrong URL format**
   - Correct: `wss://fstream.binance.com`
   - Wrong: `wss://fstream.binance.com/ws` (for combined streams)

3. **IP blocked by Binance**
   - Check if your IP is rate-limited
   - Use testnet for development: `wss://stream.binancefuture.com`

### WebSocket Disconnects Frequently

**Symptoms**: Repeated reconnection messages in logs

**Solutions**:

1. **Implement ping/pong** (already in code)
   ```go
   // Binance requires pong within 10 minutes
   ```

2. **Check network stability**
   ```bash
   ping fstream.binance.com
   ```

3. **Increase reconnect delay**
   ```bash
   TITANIUM_MARKET_RECONNECT_DELAY=10s
   ```

### Invalid Request Error

**Symptoms**: `Invalid request` from Binance

**Cause**: Wrong subscription format

**Solution**: Use combined streams URL format:
```
wss://fstream.binance.com/stream?streams=btcusdt@ticker/ethusdt@ticker
```

---

## API Issues

### Cannot GET /dashboard

**Symptoms**: Browser shows "Cannot GET /dashboard"

**Cause**: Accessing backend directly, frontend not running

**Solutions**:

1. **Start frontend**
   ```bash
   cd frontend
   npm run dev
   ```

2. **Access correct URL**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3000/api/v1/

### 500 Internal Server Error

**Diagnosis**:
```bash
docker logs titanium-engine --tail 50 | grep -i error
```

**Common Causes**:
- Database connection lost
- Redis connection lost
- Invalid request data

### CORS Errors

**Symptoms**: Browser console shows CORS errors

**Solutions**:

1. **Check Vite proxy** (development)
   ```javascript
   // vite.config.js
   proxy: {
     '/api': {
       target: 'http://localhost:3000',
       changeOrigin: true
     }
   }
   ```

2. **Configure CORS headers** (production)
   ```nginx
   # In nginx config
   add_header 'Access-Control-Allow-Origin' '*';
   ```

---

## Frontend Issues

### Blank Page

**Diagnosis**:
```bash
# Check browser console for errors
# Check Vite output
npm run dev
```

**Common Causes**:
- JavaScript errors in console
- Missing dependencies
- Build errors

**Solutions**:
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check for errors
npm run build
```

### Chart Not Loading

**Symptoms**: Market Terminal shows empty chart

**Cause**: LightweightCharts CDN blocked or failed to load

**Solutions**:

1. **Check browser network tab** for blocked resources

2. **Install locally**
   ```bash
   npm install lightweight-charts
   ```

---

## Performance Issues

### High CPU Usage

**Diagnosis**:
```bash
docker stats
```

**Solutions**:

1. **Check for runaway goroutines**
   ```bash
   curl http://localhost:3000/debug/pprof/goroutine?debug=1
   ```

2. **Reduce worker count**
   ```bash
   TITANIUM_ENGINE_MAX_WORKERS=8
   ```

### High Memory Usage

**Diagnosis**:
```bash
docker stats titanium-engine
```

**Solutions**:

1. **Check for memory leaks**
   ```bash
   curl http://localhost:3000/debug/pprof/heap > heap.prof
   go tool pprof heap.prof
   ```

2. **Reduce buffer sizes**
   ```bash
   TITANIUM_ENGINE_ORDER_BUFFER_SIZE=500
   ```

### Slow API Responses

**Diagnosis**:
```bash
# Check response times
time curl http://localhost:3000/api/v1/health
```

**Solutions**:

1. **Add database indexes**

2. **Enable query logging**
   ```go
   db.Debug()
   ```

3. **Check Redis hit rate**
   ```bash
   docker exec titanium-redis redis-cli -a $REDIS_PASSWORD INFO stats | grep hit
   ```

---

## Build Issues

### Go Build Fails

**Symptoms**: Build errors in Docker

**Diagnosis**:
```bash
docker compose build titanium 2>&1 | tail -50
```

**Common Causes**:

1. **Module issues**
   ```bash
   go mod tidy
   go mod verify
   ```

2. **Missing dependencies**
   ```bash
   go mod download
   ```

### Docker Build Cache Issues

**Solution**:
```bash
docker compose build --no-cache titanium
```

### npm Install Fails

**Common Solutions**:
```bash
# Clear npm cache
npm cache clean --force

# Use specific Node version
nvm use 18

# Delete and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## Logging & Debugging

### Enable Debug Logging

```bash
# Set log level
TITANIUM_LOG_LEVEL=debug
```

### View Structured Logs

```bash
# Parse JSON logs
docker logs titanium-engine 2>&1 | jq -r 'select(.level=="error")'
```

### Enable Tracing

```bash
# View in Jaeger
open http://localhost:16686
```

---

## Recovery Procedures

### Full Reset

```bash
# Stop everything
docker compose down -v

# Clean Docker
docker system prune -a

# Restart
docker compose up -d
```

### Restore from Backup

```bash
# Stop services
docker compose stop titanium

# Restore PostgreSQL
gunzip < backup.sql.gz | docker exec -i titanium-postgres psql -U titanium -d titanium_db

# Restart
docker compose start titanium
```

---

## Getting Help

### Information to Gather

When reporting issues, include:

1. **System info**
   ```bash
   uname -a
   docker --version
   docker compose version
   ```

2. **Container status**
   ```bash
   docker compose ps
   docker compose logs --tail 100
   ```

3. **Health check output**
   ```bash
   curl http://localhost:3000/api/v1/debug | jq
   ```

4. **Relevant log excerpts**
   ```bash
   docker logs titanium-engine 2>&1 | grep -i error | tail -20
   ```

### Resources

- GitHub Issues: https://github.com/coder7529/titanium/issues
- Binance API Docs: https://developers.binance.com/docs/derivatives/usds-margined-futures
- Fiber Docs: https://docs.gofiber.io/
- GORM Docs: https://gorm.io/docs/
