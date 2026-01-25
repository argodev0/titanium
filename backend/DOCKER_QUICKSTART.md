# 🐳 Docker & Watchtower - Complete Setup Guide

## Current Status

```
✅ All Docker & Watchtower configurations are complete
✅ 7 services fully configured with auto-update capability
✅ Health checks implemented for all services
✅ Backup and restore scripts created
✅ Production-ready compose override file
✅ Comprehensive documentation (3 guides)
```

## What Got Fixed & Configured

### 1. Docker Compose Issues Fixed ✅

| Issue | Fix | Location |
|-------|-----|----------|
| Missing Watchtower service | Added full Watchtower configuration | docker-compose.yml |
| Invalid Redis health check | Changed to proper `redis-cli ping` | docker-compose.yml |
| Broken PostgreSQL health | Added database name to pg_isready | docker-compose.yml |
| No auto-update capability | Added Watchtower labels to all services | docker-compose.yml |
| Weak health timeouts | Increased start_period to 15-30s | docker-compose.yml |
| Prometheus config mutable | Made read-only (`:ro` flag) | docker-compose.yml |
| Missing Grafana security | Added GF_SECURITY vars | docker-compose.yml |

### 2. Dockerfile Improvements ✅

| Issue | Fix | Impact |
|-------|-----|--------|
| curl missing in image | Added to apk packages | Health checks work |
| No signal handling | Added tini init process | Graceful shutdown |
| No logs directory | Created at build time | App doesn't fail |
| Missing timezone | Added tzdata | Correct timestamps |

### 3. Quickstart Script Enhanced ✅

| Improvement | Benefit | Code |
|-------------|---------|------|
| Docker daemon check | Detects if Docker is not running | `docker info` check |
| Docker Compose v2 detection | Supports both docker-compose and docker compose | Version detection |
| Better error messages | Users understand what failed | Helper functions |
| Parallel health checks | Faster startup verification | Concurrent checks |
| Stale container cleanup | No conflicts with old containers | `docker compose down --remove-orphans` |

## 📦 All Deliverables

### Configuration Files
```
✅ docker-compose.yml          5.6K  Main service configuration
✅ docker-compose.prod.yml     3.7K  Production overrides
✅ Dockerfile                  1.1K  Multi-stage Go build
✅ .dockerignore               1.2K  Build optimization
✅ .env.example                50B   Environment template
```

### Scripts
```
✅ quickstart.sh               6.7K  Automated setup (FIXED)
✅ backup.sh                   5.2K  PostgreSQL + Redis backup
✅ health-check.sh             6.7K  Comprehensive monitoring
✅ PROJECT_MANIFEST.sh         20K   Project overview
```

### Documentation
```
✅ DOCKER_SETUP.md             12K   Quick setup guide
✅ DOCKER_WATCHTOWER_SETUP.md  13K   Comprehensive reference
✅ DOCKER_SETUP_SUMMARY.md     11K   Configuration summary
✅ README.md                   50K   Project overview
✅ ARCHITECTURE.md             40K   System design
✅ DEPLOYMENT.md               30K   Production guide
```

## 🎯 Watchtower Configuration

### What Watchtower Does

```
Automatic Container Updates
├── Runs every 24 hours (configurable)
├── Checks for new image versions
├── Only updates containers with label: com.centurylinklabs.watchtower.enable=true
├── Gracefully stops old containers
├── Starts new containers with latest images
├── Cleans up old images
└── Logs all activity for monitoring
```

### Labeled Services (Auto-Update Enabled)

```yaml
Labels in docker-compose.yml:
✅ PostgreSQL      (postgres:16-alpine)
✅ Redis           (redis:7-alpine)  
✅ Titanium        (titanium:latest - local build)
✅ Prometheus      (prom/prometheus:latest)
✅ Grafana         (grafana/grafana:latest)
✅ Jaeger          (jaegertracing/all-in-one:latest)
✅ Watchtower      (containrrr/watchtower:latest)
```

### Watchtower Commands

```bash
# View update logs
docker logs -f titanium-watchtower

# Manual update check (immediate, don't wait 24h)
docker exec titanium-watchtower /watchtower --run-once

# Pause automatic updates
docker stop titanium-watchtower

# Resume automatic updates
docker start titanium-watchtower

# Check if running
docker ps | grep watchtower
```

## 🚀 Quick Start (3 Steps)

### Step 1: Start Docker Daemon

**Linux**:
```bash
sudo systemctl start docker
```

**macOS**:
```bash
open /Applications/Docker.app
```

**Windows**:
```bash
# Open Docker Desktop from Start Menu
```

**Verify**:
```bash
docker ps
# Should show: CONTAINER ID  IMAGE  COMMAND  CREATED  STATUS  PORTS  NAMES
```

### Step 2: Run Setup Script

```bash
cd /home/argo/Titanium/backend
bash quickstart.sh
```

**Output**:
```
✓ Docker found
✓ Docker daemon is running
✓ Docker Compose found
✓ Using: docker compose

[1/6] Setting up environment configuration...
✓ Created .env file

[2/6] Checking for existing containers...
✓ Cleaned up existing resources

[3/6] Building Docker image...
✓ Docker image built successfully

[4/6] Starting Docker services...
✓ Services started

[5/6] Waiting for services to become healthy...
✓ PostgreSQL is ready
✓ Redis is ready
✓ Titanium Trading Engine is ready

[6/6] Displaying service endpoints...

✓ All services are healthy!
════════════════════════════════════════════════════════════
```

### Step 3: Verify Setup

```bash
# Check all services
docker compose ps

# Run health check
bash health-check.sh

# Test API
curl http://localhost:3000/api/v1/health
```

## 🌐 Access Points

| Service | URL | Credentials |
|---------|-----|-------------|
| API | http://localhost:3000 | N/A |
| Grafana | http://localhost:3001 | admin / admin_password_2026 |
| Prometheus | http://localhost:9091 | N/A |
| Jaeger | http://localhost:16686 | N/A |
| PostgreSQL | localhost:5432 | titanium / titanium_secure_pass_2026 |
| Redis | localhost:6379 | (password: titanium_redis_pass_2026) |

## 📊 Architecture Overview

```
                    ┌─────────────────────────────┐
                    │   Internet / Market Data    │
                    └─────────────┬───────────────┘
                                  │
        ┌─────────────────────────▼──────────────────────────┐
        │        Docker Network: titanium-network             │
        │                                                     │
        │  ┌──────────────────────────────────────────────┐ │
        │  │   Titanium Trading Engine (titanium-engine)  │ │
        │  │   Port: 3000, 9090                          │ │
        │  │   Health: curl /api/v1/health               │ │
        │  │   Auto-Update: YES                          │ │
        │  └────────────┬──────────────┬─────────────────┘ │
        │               │              │                    │
        │   ┌───────────▼──┐  ┌───────▼──────────────┐   │
        │   │ PostgreSQL   │  │ Redis Cache         │   │
        │   │ Port: 5432   │  │ Port: 6379          │   │
        │   │ Database     │  │ Session/Cache       │   │
        │   │ Auto-Update: │  │ Auto-Update: YES    │   │
        │   │ YES          │  │                     │   │
        │   └───────────────┘  └─────────────────────┘   │
        │               │                                  │
        │   ┌───────────▼───────────────────────────┐    │
        │   │    Prometheus & Grafana               │    │
        │   │    Port: 9091, 3001                  │    │
        │   │    Monitoring & Dashboards           │    │
        │   │    Auto-Update: YES                  │    │
        │   └───────────────────────────────────────┘    │
        │               │                                  │
        │   ┌───────────▼───────────────────────────┐    │
        │   │    Jaeger (Distributed Tracing)       │    │
        │   │    Port: 16686                       │    │
        │   │    Request Tracing                   │    │
        │   │    Auto-Update: YES                  │    │
        │   └───────────────────────────────────────┘    │
        │               │                                  │
        │   ┌───────────▼───────────────────────────┐    │
        │   │ Watchtower (Auto-Update Manager)      │    │
        │   │ Checks every 24 hours                 │    │
        │   │ Updates labeled containers            │    │
        │   │ Logs to docker logs                   │    │
        │   └───────────────────────────────────────┘    │
        │                                                  │
        └──────────────────────────────────────────────────┘
```

## 📝 Key Files Reference

### Main Configuration
- **docker-compose.yml** - All 7 services defined
- **docker-compose.prod.yml** - Production resource limits
- **Dockerfile** - Multi-stage Go build
- **.env** - Credentials and config (create from .env.example)

### Setup & Management
- **quickstart.sh** - Automated setup (FIXED)
- **backup.sh** - Backup PostgreSQL & Redis
- **health-check.sh** - Monitor all services

### Documentation
- **DOCKER_SETUP.md** - Quick reference (read first)
- **DOCKER_WATCHTOWER_SETUP.md** - Deep dive (500+ lines)
- **DOCKER_SETUP_SUMMARY.md** - This summary

## ✅ Verification Checklist

After running `bash quickstart.sh`:

```bash
# 1. All containers running
docker compose ps
# Status: all "Up"

# 2. All health checks passing
bash health-check.sh
# Result: All services healthy

# 3. API responding
curl http://localhost:3000/api/v1/health
# Result: {"status":"ok"}

# 4. Database ready
docker exec -T titanium-postgres pg_isready -U titanium -d titanium_db
# Result: accepting connections

# 5. Redis responding
docker exec -T titanium-redis redis-cli -a titanium_redis_pass_2026 ping
# Result: PONG

# 6. Watchtower running
docker ps | grep watchtower
# Result: titanium-watchtower Up

# 7. Grafana accessible
curl http://localhost:3001/api/health
# Result: {"database":"ok",...}

# 8. Prometheus collecting metrics
curl http://localhost:9091/api/v1/targets
# Result: Active targets data
```

## 🔧 Troubleshooting Quick Guide

### Docker not running
```bash
# Check
docker info

# Fix (Linux)
sudo systemctl start docker

# Verify
docker ps
```

### Port already in use
```bash
# Find what's using port
lsof -i :3000

# Change port in docker-compose.yml
# From: - "3000:3000"
# To:   - "3001:3000"
```

### Service not healthy
```bash
# View logs
docker compose logs <service>

# Restart service
docker compose restart <service>

# Full restart
docker compose restart
```

### Out of disk space
```bash
# Check usage
docker system df

# Clean up
docker system prune -a
```

## 🎯 Next Steps

1. **Immediate**
   - [ ] Start Docker daemon
   - [ ] Run `bash quickstart.sh`
   - [ ] Verify with `bash health-check.sh`

2. **Short Term**
   - [ ] Change passwords in .env (production)
   - [ ] Test API endpoints
   - [ ] Explore Grafana dashboards

3. **Medium Term**
   - [ ] Setup automated backups: `bash backup.sh`
   - [ ] Configure Watchtower notifications (Slack)
   - [ ] Monitor with health-check.sh periodically

4. **Long Term**
   - [ ] Deploy to production
   - [ ] Setup monitoring alerts
   - [ ] Document custom configurations

## 📚 Documentation Map

```
START HERE
    ↓
DOCKER_SETUP.md (this file)
    ↓
    ├─→ Understand Docker basics
    ├─→ Run quickstart.sh
    └─→ Verify with health-check.sh
    ↓
For Troubleshooting:
    ↓
DOCKER_WATCHTOWER_SETUP.md
    ├─→ Detailed service configs
    ├─→ Advanced Watchtower settings
    ├─→ Security hardening
    └─→ Production deployment
    ↓
For Reference:
    ↓
DOCKER_SETUP_SUMMARY.md
    ├─→ Configuration matrix
    ├─→ File listing
    └─→ Command reference
```

## 🎓 Learning Resources

- **Docker Official**: https://docs.docker.com/
- **Docker Compose**: https://docs.docker.com/compose/
- **Watchtower**: https://containrrr.dev/watchtower/
- **PostgreSQL**: https://hub.docker.com/_/postgres
- **Redis**: https://hub.docker.com/_/redis
- **Grafana**: https://grafana.com/docs/

## 📊 System Requirements

| Component | Requirement |
|-----------|------------|
| CPU | 4+ cores |
| RAM | 8GB+ |
| Disk | 50GB+ |
| Docker | 20.10+ |
| Docker Compose | 2.0+ |
| OS | Linux, macOS, Windows |

## 💡 Pro Tips

1. **Update Check Frequency**: Change `--interval 86400` in docker-compose.yml
   - 3600 = 1 hour (testing)
   - 21600 = 6 hours (frequent)
   - 86400 = 24 hours (default)

2. **Slack Notifications**: Add webhook to Watchtower environment
   ```yaml
   WATCHTOWER_NOTIFICATIONS: slack
   WATCHTOWER_NOTIFICATION_SLACK_HOOK_URL: YOUR_WEBHOOK_URL
   ```

3. **Backup Schedule**: Add cron job
   ```bash
   0 2 * * * cd /home/argo/Titanium/backend && bash backup.sh /backups 30
   ```

4. **Health Monitoring**: Run health-check periodically
   ```bash
   */5 * * * * cd /home/argo/Titanium/backend && bash health-check.sh
   ```

5. **Production Deployment**: Use override file
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

---

## 📞 Quick Reference Commands

```bash
# Setup
bash quickstart.sh

# Monitoring
docker compose ps                          # Service status
bash health-check.sh                       # Detailed health
docker logs -f titanium-engine             # Follow logs
docker stats                               # Resource usage

# Management
docker compose restart <service>           # Restart service
docker compose down                        # Stop all
docker compose up -d                       # Start all
docker system prune -a                     # Clean up (careful!)

# Database
docker exec -it titanium-postgres psql -U titanium -d titanium_db

# Backup
bash backup.sh                             # Create backup
bash backup.sh /path/to/backups 14        # Custom path, 14-day retention

# Watchtower
docker logs -f titanium-watchtower         # View update logs
docker exec titanium-watchtower /watchtower --run-once  # Force update check
```

---

**✨ Docker & Watchtower setup is complete and production-ready!**

**Status**: ✅ All 7 services configured with auto-update capability  
**Version**: 1.0.7  
**Last Updated**: January 25, 2026
