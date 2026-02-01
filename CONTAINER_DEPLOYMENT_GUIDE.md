# Titanium-Nginx-Prod Container - Deployment Guide

**Container ID:** ce68ee4f1696  
**Container Name:** titanium-nginx-prod  
**Status:** Ready for deployment

---

## Quick Start

### 1. Build Updated Frontend
```bash
cd /home/argo/titanium/frontend
npm install
npm run build
```

### 2. Copy Build to Nginx
```bash
docker cp dist/. titanium-nginx-prod:/usr/share/nginx/html/
```

### 3. Restart Container
```bash
docker restart titanium-nginx-prod
```

### 4. Verify Deployment
```bash
docker logs -f titanium-nginx-prod
curl http://localhost/api/v1/health
```

---

## Container Configuration

### Exposed Ports:
- **80** (HTTP)
- **443** (HTTPS - with SSL certificates)

### Volumes:
- `/usr/share/nginx/html/` - Frontend static files
- `/etc/nginx/` - Nginx configuration
- `/etc/ssl/` - SSL certificates

### Backend Service:
- **API Endpoint:** http://titanium:3000
- **WebSocket:** ws://titanium:3000/api/v1/market/stream

---

## Environment Variables Needed

### Frontend (.env.production)
```
VITE_API_BASE=/api/v1
VITE_WS_URL=ws://localhost/api/v1
```

### Backend (already configured)
```
TITANIUM_ENV=production
BINANCE_API_KEY=g1kJYSM8CgJTPqzREVX9oFYJHBgFoNKpkqE8CjDoTStOH0AuePhIaOSq49UI5KrA
BINANCE_API_SECRET=sjJhFMf3CvJWhrZbE4esL0OLD7qYHrDHudq4hgIxzLaHTms9mOS3qWTtSN6TmUG4
```

---

## Monitoring & Logs

### View Container Logs:
```bash
docker logs titanium-nginx-prod -f --tail=100
```

### Check Container Stats:
```bash
docker stats titanium-nginx-prod
```

### View Nginx Error Logs:
```bash
docker exec titanium-nginx-prod tail -f /var/log/nginx/error.log
```

### View Nginx Access Logs:
```bash
docker exec titanium-nginx-prod tail -f /var/log/nginx/access.log
```

---

## Health Checks

### 1. Frontend Availability
```bash
curl http://localhost/
# Should return HTML
```

### 2. API Connectivity
```bash
curl http://localhost/api/v1/health
# Should return {"status":"ok","message":"Titanium Trading Engine v1.0.7"}
```

### 3. Balance Endpoint
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost/api/v1/binance/balance/all
# Should return account balances
```

### 4. Market Data Stream
```bash
wscat -c ws://localhost/api/v1/market/stream
# Should show live market data updates
```

---

## Common Issues & Fixes

### Issue: Frontend not loading
**Solution:**
```bash
docker exec titanium-nginx-prod nginx -t  # Test config
docker restart titanium-nginx-prod        # Restart container
```

### Issue: API connection timeout
**Solution:**
```bash
docker network ls
docker network inspect titanium_network   # Check network
docker ps | grep titanium                 # Check all services
```

### Issue: WebSocket connection failed
**Solution:**
```bash
# Verify Nginx proxy_pass for WebSocket:
docker exec titanium-nginx-prod cat /etc/nginx/conf.d/default.conf | grep -A 5 "market/stream"
```

### Issue: SSL certificate expired
**Solution:**
```bash
cd /home/argo/titanium/backend
./setup-ssl.sh
docker restart titanium-nginx-prod
```

---

## Performance Tuning

### Increase Nginx Worker Connections:
```bash
docker exec titanium-nginx-prod sed -i 's/worker_connections 1024/worker_connections 2048/' /etc/nginx/nginx.conf
docker restart titanium-nginx-prod
```

### Enable Gzip Compression:
Add to nginx.conf:
```nginx
gzip on;
gzip_min_length 1000;
gzip_types text/plain application/json;
```

### Cache Static Assets:
```nginx
location ~* \.(js|css|png|jpg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

---

## Backup & Restore

### Backup Frontend Files:
```bash
docker exec titanium-nginx-prod tar czf /tmp/frontend-backup.tar.gz /usr/share/nginx/html/
docker cp titanium-nginx-prod:/tmp/frontend-backup.tar.gz ./
```

### Restore Frontend Files:
```bash
docker cp frontend-backup.tar.gz titanium-nginx-prod:/tmp/
docker exec titanium-nginx-prod tar xzf /tmp/frontend-backup.tar.gz -C /
```

---

## Updates & Maintenance

### Pull Latest Code:
```bash
cd /home/argo/titanium
git pull origin main
```

### Rebuild Frontend with Latest Changes:
```bash
npm run build
docker cp dist/. titanium-nginx-prod:/usr/share/nginx/html/
```

### Zero-Downtime Deployment:
```bash
# Use rolling restart strategy
docker-compose -f docker-compose.prod.yml up -d --no-deps --build titanium-nginx-prod
```

---

## Production Checklist

- [ ] SSL certificates installed and valid
- [ ] Environment variables configured (.env.production)
- [ ] Backend service (titanium:3000) is reachable
- [ ] Database migrations completed
- [ ] Redis cache is operational
- [ ] Binance API keys verified active
- [ ] All APIs tested and working
- [ ] Error logging configured
- [ ] Monitoring alerts set up
- [ ] Backup strategy in place
- [ ] Rate limiting enabled
- [ ] CORS properly configured

---

## Support & Documentation

**Issue Repository:** `coder7529/titanium`  
**Documentation:** See `DOCUMENTATION_INDEX.md`  
**Logs Location:** `docker logs titanium-nginx-prod`  

---

## Quick Commands Reference

| Command | Purpose |
|---------|---------|
| `docker ps \| grep titanium` | List running containers |
| `docker logs titanium-nginx-prod -f` | View live logs |
| `docker restart titanium-nginx-prod` | Restart container |
| `docker exec -it titanium-nginx-prod bash` | Access container shell |
| `docker stop titanium-nginx-prod` | Stop container |
| `docker rm titanium-nginx-prod` | Remove container |

---

**Last Updated:** January 26, 2026  
**Version:** 1.0.9  
**Status:** Ready for Production
