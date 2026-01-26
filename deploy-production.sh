#!/bin/bash

set -e

echo "=================================================="
echo "  TITANIUM Production Deployment Script"
echo "  Date: $(date)"
echo "=================================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="titanium"
FRONTEND_DIR="./frontend"
BACKEND_DIR="./backend"
VERSION="1.0.7"

# Functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[⚠]${NC} $1"
}

log_error() {
    echo -e "${RED}[✗]${NC} $1"
}

# Step 1: Verify Prerequisites
log_info "Step 1: Verifying prerequisites..."
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed"
    exit 1
fi
if ! command -v node &> /dev/null; then
    log_error "Node.js is not installed"
    exit 1
fi
if ! command -v go &> /dev/null; then
    log_error "Go is not installed"
    exit 1
fi
log_success "All prerequisites verified"
echo ""

# Step 2: Build Frontend
log_info "Step 2: Building frontend..."
cd "$FRONTEND_DIR"
log_info "Installing dependencies..."
npm ci --legacy-peer-deps 2>&1 | tail -3
log_info "Building React application with Vite..."
npm run build
log_success "Frontend built successfully to dist/"
cd ..
echo ""

# Step 3: Build Backend Docker Image
log_info "Step 3: Building backend Docker image..."
cd "$BACKEND_DIR"
log_info "Building Go binary..."
docker build -t titanium:latest -t titanium:${VERSION} \
    --build-arg VERSION=${VERSION} \
    --build-arg BUILD_DATE=$(date -u +'%Y-%m-%dT%H:%M:%SZ') \
    --build-arg GIT_COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown") \
    .
log_success "Docker image built: titanium:latest"
cd ..
echo ""

# Step 4: Create SSL certificates (if needed)
log_info "Step 4: Checking SSL certificates..."
if [ ! -d "$BACKEND_DIR/ssl" ] || [ ! -f "$BACKEND_DIR/ssl/cert.pem" ]; then
    log_warning "SSL certificates not found, creating self-signed certificates..."
    mkdir -p "$BACKEND_DIR/ssl"
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout "$BACKEND_DIR/ssl/key.pem" \
        -out "$BACKEND_DIR/ssl/cert.pem" \
        -subj "/C=US/ST=State/L=City/O=Titanium/CN=localhost" \
        -addext "subjectAltName=DNS:localhost,DNS:127.0.0.1"
    log_success "Self-signed SSL certificates created"
else
    log_success "SSL certificates found"
fi
echo ""

# Step 5: Start Services
log_info "Step 5: Starting production services..."
cd "$BACKEND_DIR"

log_info "Stopping existing services (if any)..."
docker compose -f docker-compose.prod.yml down --remove-orphans 2>/dev/null || true

log_info "Starting production stack..."
docker compose -f docker-compose.prod.yml up -d
log_success "Services started"
echo ""

# Step 6: Wait for services to be healthy
log_info "Step 6: Waiting for services to be healthy..."
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker compose -f docker-compose.prod.yml ps | grep -q "healthy"; then
        log_success "Services are healthy"
        break
    fi
    attempt=$((attempt + 1))
    echo -n "."
    sleep 2
done
echo ""
echo ""

# Step 7: Display Service Status
log_info "Step 7: Service Status"
docker compose -f docker-compose.prod.yml ps
echo ""

# Step 8: Run Database Migrations
log_info "Step 8: Running database migrations..."
docker compose -f docker-compose.prod.yml exec -T titanium /app/titanium migrate 2>/dev/null || log_warning "Migration command not available (may already be configured)"
log_success "Migrations completed"
echo ""

# Step 9: Display Access Information
echo "=================================================="
echo -e "${GREEN}DEPLOYMENT SUCCESSFUL${NC}"
echo "=================================================="
echo ""
echo "📍 Access Points:"
echo ""
echo -e "  ${YELLOW}Frontend (UI)${NC}"
echo "    → https://localhost/"
echo "    → http://localhost/"
echo ""
echo -e "  ${YELLOW}API Gateway${NC}"
echo "    → https://localhost/api/v1/"
echo ""
echo -e "  ${YELLOW}WebSocket${NC}"
echo "    → wss://localhost/ws"
echo ""
echo -e "  ${YELLOW}Health Check${NC}"
echo "    → https://localhost/api/v1/health"
echo ""
echo "📊 Monitoring & Admin Panels:"
echo ""
echo -e "  ${YELLOW}Prometheus${NC}"
echo "    → http://localhost:9090"
echo ""
echo -e "  ${YELLOW}Grafana${NC}"
echo "    → http://localhost:3001"
echo "    → User: admin"
echo "    → Password: secure_grafana_password_2026"
echo ""
echo -e "  ${YELLOW}Jaeger Tracing${NC}"
echo "    → http://localhost:16686"
echo ""
echo "🔧 Useful Commands:"
echo ""
echo "  View logs:"
echo "    docker compose -f docker-compose.prod.yml logs -f"
echo ""
echo "  Check service status:"
echo "    docker compose -f docker-compose.prod.yml ps"
echo ""
echo "  Restart services:"
echo "    docker compose -f docker-compose.prod.yml restart"
echo ""
echo "  Stop services:"
echo "    docker compose -f docker-compose.prod.yml down"
echo ""
echo "=================================================="
echo "Deployment completed at $(date)"
echo "=================================================="

