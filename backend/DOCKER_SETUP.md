# Docker & Watchtower Setup Instructions

## Current Status

✅ **Docker installed**: Version 29.1.5  
❌ **Docker daemon**: Not running  
✅ **Docker Compose**: Available  

## Quick Setup Guide

### Step 1: Start Docker Daemon

**Linux**:
```bash
# If using systemd
sudo systemctl start docker
sudo systemctl enable docker  # Start on boot

# Verify
docker ps
```

**macOS** (Docker Desktop):
```bash
# Option 1: Click Docker icon in Applications/Docker.app
open /Applications/Docker.app

# Option 2: Via command line
# Install Docker Desktop from: https://www.docker.com/products/docker-desktop
```

**Windows** (Docker Desktop):
```powershell
# Start Docker Desktop from Start Menu or:
& "C:\Program Files\Docker\Docker\Docker Desktop.exe"
```

### Step 2: Verify Docker is Running

```bash
docker ps
# Should show: CONTAINER ID  IMAGE  COMMAND  CREATED  STATUS  PORTS  NAMES
```

### Step 3: Run Setup Script

Once Docker daemon is running:

```bash
cd /home/argo/Titanium/backend
bash quickstart.sh
```

## Manual Setup (If Script Fails)

### Option 1: Docker Compose Up

```bash
cd /home/argo/Titanium/backend

# Copy environment file
cp .env.example .env

# Build images
docker compose build

# Start services
docker compose up -d

# Check status
docker compose ps
```

### Option 2: Debug Individual Services

```bash
# Build only
docker compose build --no-cache titanium

# View build output
docker compose build --progress=plain

# Start individual service
docker compose up -d postgres
sleep 10
docker compose up -d redis
sleep 5
docker compose up -d titanium

# Follow logs
docker compose logs -f
```

## Configuration Files

### 1. Environment Variables (`.env`)

Already created from `.env.example`. Key variables:

```env
# PostgreSQL
POSTGRES_USER=titanium
POSTGRES_PASSWORD=titanium_secure_pass_2026
POSTGRES_DB=titanium_db

# Redis
REDIS_PASSWORD=titanium_redis_pass_2026

# Grafana
GRAFANA_PASSWORD=admin_password_2026

# Application
TITANIUM_ENV=production
TITANIUM_SERVER_PORT=3000
```

**For production, change all passwords!**

### 2. Docker Compose Files

**Main file**: `docker-compose.yml`
- Defines 7 services: PostgreSQL, Redis, Titanium, Prometheus, Grafana, Jaeger, Watchtower
- Default configuration
- All services labeled for Watchtower updates

**Production override**: `docker-compose.prod.yml`
- Resource limits (CPU, Memory)
- Enhanced logging (100MB max per file)
- 30-day Prometheus retention
- Read-only filesystem for security

**Usage**:
```bash
# Development
docker compose up -d

# Production
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 3. Build Configuration: `Dockerfile`

**Features**:
- Multi-stage build (golang:1.25 → alpine:3.19)
- Static binary compilation
- Non-root user (titanium:1000)
- Health checks enabled
- Tini init process for proper signal handling

**Custom build**:
```bash
# Build custom image
docker build -t titanium:custom .

# With build args
docker build --build-arg VERSION=1.0.8 -t titanium:1.0.8 .
```

### 4. Optimization: `.dockerignore`

Excludes unnecessary files from Docker build context:
- Git files
- Documentation
- Tests
- Cache files

Reduces build context size and build time.

## Watchtower Configuration

### How Watchtower Works

```
┌──────────────────────────────────────────┐
│  Watchtower Service                      │
│                                          │
│  Every 24 hours:                         │
│  1. Check for new image versions         │
│  2. Find containers with                 │
│     com.centurylinklabs.watchtower.      │
│     enable: "true"                       │
│  3. Pull new images                      │
│  4. Stop old containers                  │
│  5. Start new containers                 │
│  6. Clean up old images                  │
└──────────────────────────────────────────┘
```

### Current Configuration

In `docker-compose.yml`:

```yaml
watchtower:
  image: containrrr/watchtower:latest
  container_name: titanium-watchtower
  volumes:
    - /var/run/docker.sock:/var/run/docker.sock
  command:
    - --interval 86400      # Check every 24 hours
    - --cleanup             # Remove old images
    - --label-enable        # Only update labeled containers
    - --log-level info
    - titanium-engine       # Monitor this container
```

### Labeled Services for Auto-Update

All services have:
```yaml
labels:
  com.centurylinklabs.watchtower.enable: "true"
```

This enables automatic updates for:
- ✅ PostgreSQL
- ✅ Redis
- ✅ Titanium Engine
- ✅ Prometheus
- ✅ Grafana
- ✅ Jaeger
- ✅ Watchtower itself

### Watchtower Commands

```bash
# View Watchtower logs
docker logs -f titanium-watchtower

# Check if Watchtower is running
docker ps | grep watchtower

# Manual update check (don't wait 24 hours)
docker exec titanium-watchtower /watchtower --run-once

# Stop Watchtower (disable auto-updates)
docker stop titanium-watchtower

# Resume Watchtower
docker start titanium-watchtower

# Restart Watchtower
docker restart titanium-watchtower
```

### Customize Update Schedule

Edit `docker-compose.yml`:

```yaml
watchtower:
  command:
    - --interval 3600           # Check every 1 hour
    - --cleanup
    - --label-enable
    - titanium-engine
```

Common intervals:
- `300` = 5 minutes (for testing)
- `3600` = 1 hour
- `14400` = 4 hours
- `86400` = 24 hours (default)

### Add Slack Notifications

Update `docker-compose.yml`:

```yaml
watchtower:
  environment:
    WATCHTOWER_NOTIFICATIONS: slack
    WATCHTOWER_NOTIFICATION_SLACK_HOOK_URL: https://hooks.slack.com/services/YOUR/WEBHOOK/URL
    WATCHTOWER_NOTIFICATION_SLACK_IDENTIFIER: Titanium-Updates
```

Then restart:
```bash
docker compose up -d watchtower
```

## Health Check

### Quick Health Check

```bash
# Run health check script
bash health-check.sh

# With verbose output
bash health-check.sh 5 true
```

### Manual Checks

```bash
# PostgreSQL
docker exec -T titanium-postgres pg_isready -U titanium -d titanium_db

# Redis
docker exec -T titanium-redis redis-cli -a titanium_redis_pass_2026 ping

# API
curl http://localhost:3000/api/v1/health

# Prometheus
curl http://localhost:9091/api/v1/targets

# Grafana
curl http://localhost:3001/api/health
```

## Backup & Restore

### Backup Script

```bash
# Backup to default location (./.backups)
bash backup.sh

# Backup to custom location with 14-day retention
bash backup.sh /data/backups 14
```

**What gets backed up**:
- ✅ PostgreSQL database (SQL gzip)
- ✅ Redis data (TAR gzip)
- ✅ Manifest file (metadata)

### Restore from Backup

**PostgreSQL**:
```bash
BACKUP_FILE=.backups/postgres_20260125_140530.sql.gz
gunzip < $BACKUP_FILE | docker exec -i titanium-postgres psql -U titanium -d titanium_db
```

**Redis**:
```bash
BACKUP_FILE=.backups/redis_20260125_140530.tar.gz
docker cp $BACKUP_FILE titanium-redis:/tmp/backup.tar.gz
docker exec titanium-redis tar xzf /tmp/backup.tar.gz -C /
```

## Troubleshooting

### Docker Daemon Not Running

**Linux**:
```bash
# Check if docker service exists
systemctl list-unit-files | grep docker

# Start docker
sudo systemctl start docker

# Check status
sudo systemctl status docker

# Enable on boot
sudo systemctl enable docker
```

**Check permission issues**:
```bash
# Current user in docker group?
groups $USER | grep docker

# Add user to docker group (requires logout/login)
sudo usermod -aG docker $USER

# Or use sudo
sudo docker ps
```

### Port Already in Use

```bash
# Find what's using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>

# Or change port in docker-compose.yml
# Change: - "3000:3000"
# To:     - "3001:3000"
```

### Containers Not Starting

```bash
# View logs
docker compose logs

# Specific service
docker compose logs titanium

# Follow in real-time
docker compose logs -f titanium

# Last 50 lines
docker compose logs --tail=50
```

### Database Connection Issues

```bash
# Test PostgreSQL from Titanium container
docker exec -it titanium-engine nc -zv postgres 5432

# If fails, restart PostgreSQL
docker compose restart postgres

# Check PostgreSQL health
docker exec -T titanium-postgres pg_isready -U titanium -d titanium_db
```

### Out of Disk Space

```bash
# Check usage
docker system df

# Clean up unused resources
docker system prune -a  # CAREFUL: Removes all unused images/containers

# Remove specific old images
docker image prune --filter "until=72h"

# Clean volumes (CAREFUL: Removes data!)
docker volume prune
```

## Monitoring with Watchtower

### View Update History

```bash
# Watchtower logs show all updates
docker logs titanium-watchtower | grep "Pulling\|Stopping\|Starting"

# Example output:
# 2026-01-25 14:30:45 INFO: Pulling new image: postgres:16-alpine
# 2026-01-25 14:31:20 INFO: Stopping container: titanium-postgres
# 2026-01-25 14:31:21 INFO: Starting container with new image
```

### Disable Updates for Specific Service

Remove the label from service in `docker-compose.yml`:

```yaml
postgres:
  # ... config ...
  # REMOVE THIS SECTION to disable Watchtower updates
  # labels:
  #   com.centurylinklabs.watchtower.enable: "true"
```

Then restart services:
```bash
docker compose up -d
```

### Test Update Mechanism

```bash
# Manually trigger update
docker exec titanium-watchtower /watchtower --run-once

# Watch what happens in real-time
docker logs -f titanium-watchtower
```

## Production Deployment

### 1. Security Setup

```bash
# Change all passwords in .env
# Edit .env file and update:
POSTGRES_PASSWORD=your_secure_password_here
REDIS_PASSWORD=your_secure_redis_password
GRAFANA_PASSWORD=your_secure_grafana_password
```

### 2. Deploy with Production Compose

```bash
# Start with production overrides
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Verify resource limits
docker stats --no-stream
```

### 3. Setup Automated Backups

```bash
# Create cron job for daily backups
crontab -e

# Add line (2 AM daily):
0 2 * * * cd /home/argo/Titanium/backend && bash backup.sh /backups 30
```

### 4. Enable Watchtower Notifications

Update docker-compose.yml or docker-compose.prod.yml with Slack webhook.

### 5. Monitor Health

```bash
# Run health check periodically
watch -n 300 'bash health-check.sh'

# Or cron job every 5 minutes
*/5 * * * * cd /home/argo/Titanium/backend && bash health-check.sh >> /var/log/titanium-health.log 2>&1
```

## Next Steps

1. ✅ Start Docker daemon
2. ✅ Run `bash quickstart.sh`
3. ✅ Visit http://localhost:3000/api/v1/health
4. ✅ View Grafana at http://localhost:3001
5. ✅ Setup automated backups
6. ✅ Configure Watchtower notifications
7. ✅ Deploy to production

## References

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Watchtower Documentation](https://containrrr.dev/watchtower/)
- [Alpine Linux](https://alpinelinux.org/)
- [PostgreSQL Docker](https://hub.docker.com/_/postgres)
- [Redis Docker](https://hub.docker.com/_/redis)

## Support

For issues, check:
1. `docker compose logs` - All service logs
2. `bash health-check.sh` - Service health status
3. `docker inspect <container>` - Container details
4. `/home/argo/Titanium/backend/DOCKER_WATCHTOWER_SETUP.md` - Full documentation
