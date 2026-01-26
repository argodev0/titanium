# Production Deployment Guide

This guide covers deploying TITANIUM to production environments.

## Deployment Options

1. **Docker Compose** - Single server deployment
2. **Kubernetes** - Scalable orchestration (future)
3. **Cloud Managed** - AWS/GCP/Azure services (future)

---

## Pre-Production Checklist

### Security
- [ ] Change all default passwords
- [ ] Configure SSL/TLS certificates
- [ ] Set up firewall rules
- [ ] Enable API authentication
- [ ] Configure rate limiting
- [ ] Set up backup procedures

### Infrastructure
- [ ] Provision server with adequate resources
- [ ] Set up monitoring and alerting
- [ ] Configure log aggregation
- [ ] Set up CI/CD pipeline

### Configuration
- [ ] Update environment variables for production
- [ ] Configure Binance API keys (if live trading)
- [ ] Set appropriate resource limits
- [ ] Configure health checks

---

## Server Requirements

### Minimum Specifications

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 2 cores | 4+ cores |
| RAM | 4 GB | 8+ GB |
| Storage | 40 GB SSD | 100+ GB SSD |
| Network | 100 Mbps | 1 Gbps |

### Software Requirements

- Ubuntu 22.04 LTS or Debian 12
- Docker Engine 25.x
- Docker Compose 2.24+

---

## Docker Compose Production Deployment

### 1. Prepare Server

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo apt install docker-compose-plugin
```

### 2. Clone Repository

```bash
git clone https://github.com/coder7529/titanium.git
cd titanium/backend
```

### 3. Configure Production Environment

Create `.env.production`:

```bash
# .env.production
TITANIUM_ENV=production
TITANIUM_SERVER_HOST=0.0.0.0
TITANIUM_SERVER_PORT=3000

# Database - USE STRONG PASSWORDS
TITANIUM_DATABASE_HOST=postgres
TITANIUM_DATABASE_PORT=5432
TITANIUM_DATABASE_USER=titanium
TITANIUM_DATABASE_PASSWORD=<GENERATE_STRONG_PASSWORD_32_CHARS>
TITANIUM_DATABASE_DBNAME=titanium_db
TITANIUM_DATABASE_SSLMODE=require
TITANIUM_DATABASE_MAX_CONNS=50
TITANIUM_DATABASE_MIN_CONNS=10

# Redis - USE STRONG PASSWORD
TITANIUM_REDIS_HOST=redis
TITANIUM_REDIS_PORT=6379
TITANIUM_REDIS_PASSWORD=<GENERATE_STRONG_PASSWORD_32_CHARS>
TITANIUM_REDIS_DB=0
TITANIUM_REDIS_POOL_SIZE=20

# Market Data
TITANIUM_MARKET_WEBSOCKET_URL=wss://fstream.binance.com
TITANIUM_MARKET_REST_URL=https://fapi.binance.com
TITANIUM_MARKET_SYMBOLS=BTCUSDT,ETHUSDT,SOLUSDT

# Engine Settings
TITANIUM_ENGINE_MAX_WORKERS=32
TITANIUM_ENGINE_ORDER_BUFFER_SIZE=5000

# Binance API (for live trading)
# TITANIUM_BINANCE_API_KEY=your_api_key
# TITANIUM_BINANCE_API_SECRET=your_api_secret
```

Generate strong passwords:
```bash
openssl rand -base64 32
```

### 4. Use Production Docker Compose

Create or modify `docker-compose.prod.yml`:

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    container_name: titanium-postgres
    environment:
      POSTGRES_USER: ${TITANIUM_DATABASE_USER}
      POSTGRES_PASSWORD: ${TITANIUM_DATABASE_PASSWORD}
      POSTGRES_DB: ${TITANIUM_DATABASE_DBNAME}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U titanium -d titanium_db"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - titanium-network
    restart: always
    deploy:
      resources:
        limits:
          memory: 2G

  redis:
    image: redis:7-alpine
    container_name: titanium-redis
    command: redis-server --appendonly yes --requirepass ${TITANIUM_REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "-a", "${TITANIUM_REDIS_PASSWORD}", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - titanium-network
    restart: always
    deploy:
      resources:
        limits:
          memory: 1G

  titanium:
    build:
      context: .
      dockerfile: Dockerfile
    image: titanium:latest
    container_name: titanium-engine
    env_file: .env.production
    ports:
      - "3000:3000"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/v1/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - titanium-network
    restart: always
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 4G

  prometheus:
    image: prom/prometheus:latest
    container_name: titanium-prometheus
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.retention.time=30d'
    networks:
      - titanium-network
    restart: always

  grafana:
    image: grafana/grafana:latest
    container_name: titanium-grafana
    environment:
      GF_SECURITY_ADMIN_PASSWORD: ${GRAFANA_ADMIN_PASSWORD:-admin}
      GF_SERVER_ROOT_URL: https://grafana.yourdomain.com
    volumes:
      - grafana_data:/var/lib/grafana
    networks:
      - titanium-network
    restart: always

volumes:
  postgres_data:
  redis_data:
  prometheus_data:
  grafana_data:

networks:
  titanium-network:
    driver: bridge
```

### 5. Deploy

```bash
# Build and start
docker compose -f docker-compose.prod.yml up -d --build

# Check status
docker compose -f docker-compose.prod.yml ps

# View logs
docker compose -f docker-compose.prod.yml logs -f titanium
```

---

## Reverse Proxy Setup (Nginx)

### Install Nginx

```bash
sudo apt install nginx certbot python3-certbot-nginx
```

### Configure Nginx

Create `/etc/nginx/sites-available/titanium`:

```nginx
# API Backend
server {
    listen 80;
    server_name api.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# Grafana
server {
    listen 80;
    server_name grafana.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Enable Site

```bash
sudo ln -s /etc/nginx/sites-available/titanium /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### SSL Certificates

```bash
sudo certbot --nginx -d api.yourdomain.com -d grafana.yourdomain.com
```

---

## Frontend Deployment

### Build for Production

```bash
cd frontend
npm install
npm run build
```

### Serve with Nginx

Add to Nginx configuration:

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/titanium/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### Deploy Frontend Files

```bash
sudo mkdir -p /var/www/titanium/frontend
sudo cp -r frontend/dist/* /var/www/titanium/frontend/
sudo chown -R www-data:www-data /var/www/titanium
```

---

## Database Backups

### Automated Backup Script

Create `/opt/titanium/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/opt/titanium/backups"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=30

mkdir -p $BACKUP_DIR

# Backup PostgreSQL
docker exec titanium-postgres pg_dump -U titanium titanium_db | gzip > $BACKUP_DIR/postgres_$DATE.sql.gz

# Backup Redis
docker exec titanium-redis redis-cli -a $REDIS_PASSWORD BGSAVE
docker cp titanium-redis:/data/dump.rdb $BACKUP_DIR/redis_$DATE.rdb

# Clean old backups
find $BACKUP_DIR -type f -mtime +$RETENTION_DAYS -delete

echo "Backup completed: $DATE"
```

### Schedule with Cron

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /opt/titanium/backup.sh >> /var/log/titanium-backup.log 2>&1
```

---

## Monitoring & Alerting

### Prometheus Alerting Rules

Create `prometheus-alerts.yml`:

```yaml
groups:
  - name: titanium
    rules:
      - alert: TitaniumDown
        expr: up{job="titanium"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "Titanium is down"

      - alert: HighErrorRate
        expr: rate(titanium_http_errors_total[5m]) > 0.1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High error rate detected"

      - alert: WebSocketDisconnected
        expr: titanium_websocket_connected == 0
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "WebSocket disconnected from exchange"
```

### Grafana Alerts

Configure in Grafana UI:
1. Go to Alerting > Alert rules
2. Create alerts for key metrics
3. Configure notification channels (Email, Slack, etc.)

---

## Security Hardening

### Firewall (UFW)

```bash
# Allow SSH
sudo ufw allow ssh

# Allow HTTP/HTTPS
sudo ufw allow 80
sudo ufw allow 443

# Enable firewall
sudo ufw enable
```

### Docker Security

```bash
# Run containers as non-root (already configured in Dockerfile)
# Limit container capabilities
# Use read-only filesystems where possible
```

### Rate Limiting (Nginx)

```nginx
# In http block
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;

# In server block
location /api {
    limit_req zone=api burst=20 nodelay;
    proxy_pass http://localhost:3000;
}
```

---

## Scaling Considerations

### Horizontal Scaling

For high-traffic deployments:

1. **Load Balancer**: Use nginx or HAProxy
2. **Multiple Instances**: Run multiple titanium containers
3. **Database**: Consider PostgreSQL replication
4. **Redis**: Use Redis Cluster or Sentinel

### Kubernetes (Future)

For Kubernetes deployment, Helm charts will be provided in future releases.

---

## Rollback Procedure

### Quick Rollback

```bash
# Stop current version
docker compose -f docker-compose.prod.yml down

# Restore previous image
docker tag titanium:previous titanium:latest

# Start
docker compose -f docker-compose.prod.yml up -d
```

### Database Rollback

```bash
# Restore from backup
gunzip < /opt/titanium/backups/postgres_YYYYMMDD.sql.gz | \
  docker exec -i titanium-postgres psql -U titanium -d titanium_db
```

---

## Health Checks

### Manual Health Check

```bash
# API Health
curl -f http://localhost:3000/api/v1/health

# Full Debug Info
curl http://localhost:3000/api/v1/debug | jq

# Database
docker exec titanium-postgres pg_isready -U titanium

# Redis
docker exec titanium-redis redis-cli -a $REDIS_PASSWORD ping
```

### Automated Monitoring

Use Prometheus + Grafana + Alertmanager for production monitoring.

---

## Troubleshooting

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for common production issues.
