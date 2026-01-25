# Docker & Watchtower Configuration Guide

## Overview

This guide explains the complete Docker and Watchtower setup for the Titanium Trading Engine.

## Docker Setup

### Prerequisites

- **Docker Engine**: 20.10+ ([Install Docker](https://docs.docker.com/engine/install/))
- **Docker Compose**: 2.0+ (included with Docker Desktop) ([Install Docker Compose](https://docs.docker.com/compose/install/))
- **System Resources**:
  - CPU: 4+ cores recommended
  - RAM: 8GB+ recommended
  - Disk: 50GB+ for data persistence

### Quick Start

```bash
# Navigate to backend directory
cd /home/argo/Titanium/backend

# Run automated setup
bash quickstart.sh
```

## Service Configuration

### 1. PostgreSQL Database

**Container**: `titanium-postgres`  
**Image**: `postgres:16-alpine`  
**Port**: 5432

**Features**:
- Persistent data volume: `postgres_data`
- Health checks every 10 seconds
- Auto-initialization from migrations
- UTF-8 encoding support

**Access**:
```bash
# Via Docker
docker exec -it titanium-postgres psql -U titanium -d titanium_db

# Via local psql
psql -h localhost -U titanium -d titanium_db
# Password: titanium_secure_pass_2026
```

### 2. Redis Cache

**Container**: `titanium-redis`  
**Image**: `redis:7-alpine`  
**Port**: 6379

**Features**:
- Password protection: `titanium_redis_pass_2026`
- AOF persistence enabled
- Health checks every 10 seconds
- Persistent data volume: `redis_data`

**Access**:
```bash
# Via Docker
docker exec -it titanium-redis redis-cli -a titanium_redis_pass_2026

# Via local redis-cli
redis-cli -h localhost -a titanium_redis_pass_2026
```

### 3. Titanium Trading Engine

**Container**: `titanium-engine`  
**Image**: `titanium:latest` (built locally)  
**Ports**: 3000 (API), 9090 (Metrics)

**Features**:
- Multi-stage Docker build
- Non-root user (titanium:1000)
- Health checks every 30 seconds
- Graceful shutdown handling
- Volume-mounted logs directory

**Access**:
```bash
# API
curl http://localhost:3000/api/v1/health

# View logs
docker logs -f titanium-engine

# Execute command in container
docker exec -it titanium-engine ./titanium --version
```

### 4. Prometheus Metrics

**Container**: `titanium-prometheus`  
**Image**: `prom/prometheus:latest`  
**Port**: 9091

**Features**:
- Scrapes Titanium metrics every 15 seconds
- 15-day retention
- Time-series database
- Configuration: `prometheus.yml`

**Access**:
```bash
# Web UI
http://localhost:9091

# Query endpoint
curl http://localhost:9091/api/v1/query?query=up
```

### 5. Grafana Dashboards

**Container**: `titanium-grafana`  
**Image**: `grafana/grafana:latest`  
**Port**: 3001

**Features**:
- Pre-configured Prometheus datasource
- Admin credentials: `admin` / `admin_password_2026`
- Persistent dashboards: `grafana_data`
- Custom plugins support

**Access**:
```bash
# Web UI
http://localhost:3001

# Login
Username: admin
Password: admin_password_2026
```

**Default Dashboards**:
- System Overview
- Titanium Performance
- Redis Metrics
- PostgreSQL Metrics

### 6. Jaeger Distributed Tracing

**Container**: `titanium-jaeger`  
**Image**: `jaegertracing/all-in-one:latest`  
**Port**: 16686 (UI), 14268 (Collector), 6831 (UDP Agent)

**Features**:
- Real-time trace collection
- Service dependency graph
- Latency analysis
- Error tracking

**Access**:
```bash
# Web UI
http://localhost:16686

# Services available
- Titanium
- PostgreSQL (via JDBC)
- Redis (via client)
```

### 7. Watchtower Auto-Updates

**Container**: `titanium-watchtower`  
**Image**: `containrrr/watchtower:latest`

**Features**:
- Automatic container image updates
- Daily check at 00:00 UTC
- Only updates labeled containers
- Clean up old images
- Graceful restart

## Watchtower Configuration

### How It Works

Watchtower monitors Docker containers and automatically updates them when new images are available:

```
1. Daily check (86400 seconds = 24 hours)
2. Find containers with label: com.centurylinklabs.watchtower.enable=true
3. Check for new image versions
4. Pull new images
5. Stop old containers
6. Start new containers with updated images
7. Remove old images (cleanup)
```

### Labeled Containers

The following containers have Watchtower enabled:

```yaml
labels:
  com.centurylinklabs.watchtower.enable: "true"
```

**Containers**:
- `titanium-postgres` (PostgreSQL updates)
- `titanium-redis` (Redis updates)
- `titanium-engine` (Titanium app updates)
- `titanium-prometheus` (Prometheus updates)
- `titanium-grafana` (Grafana updates)
- `titanium-jaeger` (Jaeger updates)

### Watchtower Commands

```bash
# View Watchtower logs
docker logs -f titanium-watchtower

# Manual update check (run now instead of waiting)
docker exec titanium-watchtower /watchtower --run-once

# Restart Watchtower
docker restart titanium-watchtower

# Stop automatic updates (useful for testing)
docker stop titanium-watchtower

# Resume automatic updates
docker start titanium-watchtower
```

### Watchtower Configuration Options

Current settings in `docker-compose.yml`:

```yaml
watchtower:
  image: containrrr/watchtower:latest
  volumes:
    - /var/run/docker.sock:/var/run/docker.sock  # Docker API access
  command:
    - --interval 86400           # Check every 24 hours
    - --cleanup                  # Remove old images
    - --label-enable             # Only update labeled containers
    - --log-level info           # Log level
    - titanium-engine            # Monitor this container
  environment:
    WATCHTOWER_TIMEOUT: 60s      # Update timeout
    WATCHTOWER_POLL_INTERVAL: 86400  # Poll interval in seconds
```

### Customizing Update Schedule

To change update frequency, edit `docker-compose.yml`:

```yaml
# Update every 6 hours (21600 seconds)
- --interval 21600

# Update every 1 hour (3600 seconds)
- --interval 3600

# Update every 30 minutes (1800 seconds)
- --interval 1800

# Check every 5 minutes but only update between 2-3 AM (cron)
- --interval 300
- --schedule "0 2 * * *"
```

### Watchtower Notifications

To add Slack/Email notifications, extend the Watchtower service:

```yaml
watchtower:
  # ... existing config ...
  environment:
    WATCHTOWER_TIMEOUT: 60s
    WATCHTOWER_POLL_INTERVAL: 86400
    # Slack notifications
    WATCHTOWER_NOTIFICATIONS: slack
    WATCHTOWER_NOTIFICATION_SLACK_HOOK_URL: https://hooks.slack.com/services/YOUR/HOOK/URL
    WATCHTOWER_NOTIFICATION_SLACK_IDENTIFIER: Titanium-Updates
```

## Docker Management Commands

### View Status

```bash
# List running containers
docker ps

# List all containers (including stopped)
docker ps -a

# Show container stats (CPU, Memory, I/O)
docker stats

# Inspect specific container
docker inspect titanium-engine

# View Docker Compose status
docker compose ps
```

### View Logs

```bash
# View all services
docker compose logs

# Follow logs (live)
docker compose logs -f

# Specific service
docker compose logs titanium

# Last 100 lines
docker compose logs --tail=100

# Timestamps
docker compose logs -t
```

### Container Operations

```bash
# Start all services
docker compose up -d

# Stop all services
docker compose down

# Stop and remove volumes (careful!)
docker compose down -v

# Restart services
docker compose restart

# Restart specific service
docker compose restart titanium

# View container processes
docker top titanium-engine

# Execute command in running container
docker exec -it titanium-engine /bin/sh
```

### Image Management

```bash
# List images
docker images

# Remove unused images
docker image prune -a

# Remove specific image
docker rmi titanium:latest

# Push image to registry
docker tag titanium:latest myregistry/titanium:1.0.7
docker push myregistry/titanium:1.0.7
```

### Volume Management

```bash
# List volumes
docker volume ls

# Inspect volume
docker volume inspect titanium_postgres_data

# Remove unused volumes
docker volume prune

# Backup PostgreSQL volume
docker run --rm -v titanium_postgres_data:/data -v $(pwd):/backup \
  alpine tar czf /backup/postgres_backup.tar.gz /data
```

## Troubleshooting

### Services Not Starting

**Check Docker daemon**:
```bash
docker info
# If error, start Docker service:
# Linux: sudo systemctl start docker
# macOS: open /Applications/Docker.app
# Windows: Start Docker Desktop
```

**Check port conflicts**:
```bash
# Find process using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Change ports in docker-compose.yml if needed
```

**Check logs**:
```bash
docker compose logs -f
```

### Health Checks Failing

**PostgreSQL not ready**:
```bash
docker exec titanium-postgres pg_isready -U titanium -d titanium_db
# Check logs
docker logs titanium-postgres
```

**Redis not responding**:
```bash
docker exec titanium-redis redis-cli -a titanium_redis_pass_2026 ping
# Should return: PONG
```

**Titanium service down**:
```bash
# Check health endpoint
curl -v http://localhost:3000/api/v1/health

# Check logs
docker logs -f titanium-engine

# Check dependencies
docker exec -it titanium-engine nc -zv postgres 5432
docker exec -it titanium-engine nc -zv redis 6379
```

### Disk Space Issues

```bash
# Check disk usage
docker system df

# Clean up unused resources
docker system prune -a

# Remove old logs
docker exec titanium-engine truncate -s 0 /var/log/titanium.log
```

### Memory/CPU Issues

```bash
# Check resource usage
docker stats

# Limit container resources in docker-compose.yml:
deploy:
  resources:
    limits:
      cpus: '2'
      memory: 4G
    reservations:
      cpus: '1'
      memory: 2G
```

## Security Considerations

### Password Management

**Current defaults** (CHANGE IN PRODUCTION):
- PostgreSQL: `titanium_secure_pass_2026`
- Redis: `titanium_redis_pass_2026`
- Grafana: `admin_password_2026`

**Update credentials**:
1. Change in `.env` file
2. Update `docker-compose.yml` environment variables
3. Run: `docker compose down -v && docker compose up -d`

### Network Security

**Enable firewall**:
```bash
# Only allow local access
docker network inspect titanium-network

# Restrict external access in firewall
sudo ufw allow 3000/tcp from 127.0.0.1  # Local only
```

**Expose only API port**:
```yaml
# In docker-compose.yml, remove internal service ports:
# Bad:  - "5432:5432"
# Good: - "5432:5432" # PostgreSQL (internal only)
```

### Container Security

```bash
# Run with read-only filesystem
read_only: true
tmpfs:
  - /tmp
  - /run

# Drop capabilities
cap_drop:
  - ALL
cap_add:
  - NET_BIND_SERVICE

# No privileged mode
privileged: false

# User permissions
user: "1000:1000"
```

## Production Deployment

### Docker Compose Override

Create `docker-compose.prod.yml`:

```yaml
version: '3.9'
services:
  titanium:
    restart: always
    deploy:
      resources:
        limits:
          cpus: '4'
          memory: 8G
        reservations:
          cpus: '2'
          memory: 4G
  postgres:
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}  # Use .env
  redis:
    command: redis-server --requirepass ${REDIS_PASSWORD} --maxmemory 4gb --maxmemory-policy allkeys-lru
```

**Run production compose**:
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Backup Strategy

**Automated PostgreSQL backups**:
```bash
#!/bin/bash
BACKUP_DIR=/backups
DATE=$(date +%Y%m%d_%H%M%S)

docker exec titanium-postgres pg_dump -U titanium titanium_db | \
  gzip > $BACKUP_DIR/titanium_$DATE.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "titanium_*.sql.gz" -mtime +30 -delete
```

**Redis persistence**:
```bash
# Already enabled with AOF
# Backup RDB/AOF files from redis_data volume
docker run --rm -v titanium_redis_data:/data -v /backups:/backup \
  alpine tar czf /backup/redis_backup.tar.gz /data/
```

## Monitoring

### Prometheus Queries

```promql
# CPU usage
rate(container_cpu_usage_seconds_total[5m])

# Memory usage
container_memory_usage_bytes

# Network I/O
rate(container_network_receive_bytes_total[5m])

# Disk usage
container_fs_usage_bytes
```

### Grafana Alerts

Set up alerts for:
- High memory usage (>80%)
- High CPU usage (>80%)
- Disk space low (<10%)
- Service down (health check failed)
- PostgreSQL replication lag

### Watchtower Monitoring

```bash
# Alert if Watchtower doesn't run
curl -X GET http://localhost:6789/health

# Metrics endpoint
curl http://localhost:8888/metrics
```

## References

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Watchtower Documentation](https://containrrr.dev/watchtower/)
- [PostgreSQL Docker Documentation](https://hub.docker.com/_/postgres)
- [Redis Docker Documentation](https://hub.docker.com/_/redis)
- [Grafana Documentation](https://grafana.com/docs/)
