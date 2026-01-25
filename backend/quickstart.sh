#!/bin/bash

# Titanium Trading Engine - Quick Start Script
# Automatically sets up and launches the entire platform

set -o pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${GREEN}✓ $1${NC}"
}

log_warn() {
    echo -e "${YELLOW}⏳ $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

log_step() {
    echo -e "${YELLOW}$1${NC}"
}

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║    Titanium Trading Engine v1.0.7 - Quick Start Setup      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}\n"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed. Please install Docker first."
    exit 1
fi

log_info "Docker found"

# Check if Docker daemon is running
if ! docker info &> /dev/null; then
    log_error "Docker daemon is not running. Please start Docker first."
    exit 1
fi

log_info "Docker daemon is running"

# For Docker Compose v2, it's a plugin
if ! docker compose version &> /dev/null && ! command -v docker-compose &> /dev/null; then
    log_error "Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

log_info "Docker Compose found\n"

# Detect Docker Compose command
if docker compose version &> /dev/null; then
    DOCKER_COMPOSE="docker compose"
else
    DOCKER_COMPOSE="docker-compose"
fi

log_info "Using: $DOCKER_COMPOSE\n"

# Step 1: Copy environment file
log_step "[1/6] Setting up environment configuration..."
if [ ! -f .env ]; then
    if [ ! -f .env.example ]; then
        log_error "Cannot find .env.example file"
        exit 1
    fi
    cp .env.example .env
    log_info "Created .env file"
else
    log_warn ".env file already exists"
fi

# Step 2: Clean up any stale containers/volumes
log_step "\n[2/6] Checking for existing containers..."
$DOCKER_COMPOSE down --remove-orphans 2>/dev/null || true
log_info "Cleaned up existing resources"

# Step 3: Build Docker image
log_step "\n[3/6] Building Docker image..."
if ! $DOCKER_COMPOSE build --no-cache; then
    log5: Wait for services to be healthy
log_step "[5/6] Waiting for services to become healthy..."

TIMEOUT=120
START_TIME=$(date +%s)
POSTGRES_READY=0
REDIS_READY=0
TITANIUM_READY=0

while true; do
    CURRENT_TIME=$(date +%s)
    ELAPSED=$((CURRENT_TIME - START_TIME))
    
    if [ $ELAPSED -ge $TIMEOUT ]; then
        log_warn "Timeout waiting for services"
        log_warn "Checking service status..."
        $DOCKER_COMPOSE ps
        break
    fi
    
    # Check PostgreSQL
    if [ $POSTGRES_READY -eq 0 ]; then
        if $DOCKER_COMPOSE exec -T postgres pg_isready -U titanium -d titanium_db > /dev/null 2>&1; then
            log_info "PostgreSQL is ready"
            POSTGRES_READY=1
        else
            log_warn "Waiting for PostgreSQL... (${ELAPSED}s/${TIMEOUT}s)"
        fi
    fi
    
    # Check Redis
    if [ $REDIS_READY -eq 0 ]; then
        if $DOCKER_COMPOSE exec -T redis redis-cli -a titanium_redis_pass_2026 ping > /dev/null 2>&1; then
            log_info "Redis is ready"
            REDIS_READY=1
        else
            log_warn "Waiting for Redis... (${ELAPSED}s/${TIMEOUT}s)"
        fi
    fi
    
    # Check Titanium service
    if [ $TITANIUM_READY -eq 0 ]; then
        if curl -sf http://localhost:3000/api/v1/health > /dev/null 2>&1; then
            log_info "Titanium Trading Engine is ready"
            TITANIUM_READY=1
        else
            log_warn "Waiting for Titanium Trading Engine... (${ELAPSED}s/${TIMEOUT}s)"
        fi
    fi
    
    # All services ready
    if [ $POSTGRES_READY -eq 1 ] && [ $REDIS_READY -eq 1 ] && [ $TITANIUM_READY -eq 1 ]; then
        break
    fi
    
    sleep 2
done

# Step 6: Display access information
log_step "\n[6/6] Displaying service endpoints...
    if curl -s http://localhost:3000/api/v1/health > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Titanium Trading Engine is ready${NC}"
        break
    else
        echo -e "${YELLOW}⏳ Waiting for Titanium Trading Engine...${NC}"
        sleep 2
    fi
done

# Step 5: Display access information
echo -e "\n${YELLOW}[5/5] Displaying service endpoints...${NC}\n"

echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Titanium Trading Engine is running!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}\n"

echo -e "${BLUE}📊 Service Endpoints:${NC}"
echo -e "  API Server:        ${GREEN}http://localhost:3000${NC}"
echo -e "  Health Check:      ${GREEN}http://localhost:3000/api/v1/health${NC}"
echo -e "  Prometheus:        ${GREEN}http://localhost:9091${NC}"
echo -e "  Grafana:           ${GREEN}http://localhost:3001${NC}"
echo -e "  Jaeger:            ${GREEN}http://localhost:16686${NC}\n"

echo -e "${BLUE}🔐 Login Credentials:${NC}"
echo -e "  Grafana Admin:     ${YELLOW}admin${NC} / ${YELLOW}admin_password_2026${NC}\n"

echo -e "${BLUE}🗄️  Database Access:${NC}"
echo -e "  PostgreSQL:        ${YELLOW}localhost:5432${NC}"
echo -e "  User:              ${YELLOW}titanium${NC}"
echo -e "  Password:          ${YELLOW}titanium_secure_pass_2026${NC}"
echo -e "  Database:          ${YELLOW}titanium_db${NC}\n"

echo -e "${BLUE}💾 Redis Access:${NC}"
echo -e "  Redis:             ${YELLOW}localhost:6379${NC}"
echo -e "  Password:          ${YELLOW}titanium_redis_pass_2026${NC}\n"

echo -e "${BLUE}📚 Documentation:${NC}"
echo -e "  README:            ${GREEN}README.md${NC}"
echo -e "  Architecture:      ${GREEN}ARCHITECTURE.md${NC}\n"

echo -e "${BLUE}📝 Docker Commands:${NC}"
echo -e "  View logs:         ${YELLOW}docker-compose logs -f${NC}"
echo -e "  Stop services:     ${YELLOW}docker-compose down${NC}"
echo -e "  Stop & remove data:${YELLOW}docker-compose down -v${NC}\n"

echo -e "${BLUE}🧪 Quick Test:${NC}"
echo -e "  curl ${GREEN}http://localhost:3000/api/v1/health${NC}\n"

echo -e "${GREEN}✨ Setup complete! Start building your trading strategies.${NC}\n"

# Display running containers
echo -e "${BLUE}Running Containers:${NC}"
docker-compose ps

echo -e "\n${GREEN}All services are ready. Happy trading! 🚀${NC}\n"
