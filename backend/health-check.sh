#!/bin/bash

# Titanium Trading Engine - Comprehensive Health Check
# Monitors all services and reports status

set -o pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
ORANGE='\033[0;33m'
NC='\033[0m'

# Configuration
CHECK_INTERVAL="${1:-5}"
VERBOSE="${2:-false}"

# Stats
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0
WARNING_CHECKS=0

# Functions
check_service() {
    local name=$1
    local check_cmd=$2
    local critical=${3:-true}
    
    ((TOTAL_CHECKS++))
    
    if eval "$check_cmd" &> /dev/null; then
        echo -e "${GREEN}✓${NC} $name"
        ((PASSED_CHECKS++))
        return 0
    else
        if [ "$critical" = "true" ]; then
            echo -e "${RED}✗${NC} $name"
            ((FAILED_CHECKS++))
        else
            echo -e "${YELLOW}⚠${NC} $name (warning)"
            ((WARNING_CHECKS++))
        fi
        return 1
    fi
}

get_metric() {
    local name=$1
    local cmd=$2
    
    local result=$(eval "$cmd" 2>/dev/null || echo "N/A")
    printf "%-30s: %s\n" "$name" "$result"
}

print_header() {
    echo -e "\n${BLUE}═══════════════════════════════════════════════════════════${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}\n"
}

# Main checks
print_header "Titanium Trading Engine - Health Check"

echo -e "${YELLOW}Timestamp:${NC} $(date)\n"

# Docker Check
print_header "Docker & System"
check_service "Docker daemon" "docker info > /dev/null"
check_service "Docker Compose" "docker compose version > /dev/null || docker-compose version > /dev/null"

# Container Checks
print_header "Running Containers"
check_service "PostgreSQL" "docker inspect titanium-postgres --format='{{.State.Running}}' | grep -q true"
check_service "Redis" "docker inspect titanium-redis --format='{{.State.Running}}' | grep -q true"
check_service "Titanium Engine" "docker inspect titanium-engine --format='{{.State.Running}}' | grep -q true"
check_service "Prometheus" "docker inspect titanium-prometheus --format='{{.State.Running}}' | grep -q true"
check_service "Grafana" "docker inspect titanium-grafana --format='{{.State.Running}}' | grep -q true"
check_service "Jaeger" "docker inspect titanium-jaeger --format='{{.State.Running}}' | grep -q true"
check_service "Watchtower" "docker inspect titanium-watchtower --format='{{.State.Running}}' | grep -q true" "false"

# Service Health Checks
print_header "Service Health"
check_service "PostgreSQL Ready" "docker exec -T titanium-postgres pg_isready -U titanium -d titanium_db > /dev/null"
check_service "Redis Responsive" "docker exec -T titanium-redis redis-cli -a titanium_redis_pass_2026 ping | grep -q PONG"
check_service "API Endpoint" "curl -sf http://localhost:3000/api/v1/health > /dev/null"
check_service "Prometheus Endpoint" "curl -sf http://localhost:9091/api/v1/targets > /dev/null"
check_service "Grafana Dashboard" "curl -sf http://localhost:3001/api/health > /dev/null" "false"
check_service "Jaeger UI" "curl -sf http://localhost:16686/api/services > /dev/null" "false"

# Port Checks
print_header "Port Availability"
check_service "Port 3000 (API)" "nc -z 127.0.0.1 3000"
check_service "Port 5432 (PostgreSQL)" "nc -z 127.0.0.1 5432"
check_service "Port 6379 (Redis)" "nc -z 127.0.0.1 6379"
check_service "Port 9091 (Prometheus)" "nc -z 127.0.0.1 9091"
check_service "Port 3001 (Grafana)" "nc -z 127.0.0.1 3001"
check_service "Port 16686 (Jaeger)" "nc -z 127.0.0.1 16686"

# Network Check
print_header "Network Connectivity"
check_service "PostgreSQL Network" "docker exec -T titanium-engine nc -zv postgres 5432 2>&1 | grep -q succeeded"
check_service "Redis Network" "docker exec -T titanium-engine nc -zv redis 6379 2>&1 | grep -q succeeded"

# Metrics
print_header "System Metrics"

echo -e "${BLUE}Docker Resource Usage:${NC}"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}" 2>/dev/null | head -8

echo -e "\n${BLUE}Disk Usage:${NC}"
docker system df 2>/dev/null | grep "TYPE\|Images\|Containers\|Local Volumes"

echo -e "\n${BLUE}Database Status:${NC}"
POSTGRES_SIZE=$(docker exec -T titanium-postgres psql -U titanium -d titanium_db -t -c "SELECT pg_size_pretty(pg_database_size('titanium_db'));" 2>/dev/null || echo "N/A")
get_metric "PostgreSQL Size" "echo '$POSTGRES_SIZE'"

REDIS_INFO=$(docker exec -T titanium-redis redis-cli -a titanium_redis_pass_2026 info stats 2>/dev/null | grep total_commands_processed | cut -d: -f2 || echo "N/A")
get_metric "Redis Commands Processed" "echo '$REDIS_INFO'"

# Container Details
if [ "$VERBOSE" = "true" ]; then
    print_header "Container Details"
    
    echo -e "${BLUE}PostgreSQL:${NC}"
    docker inspect titanium-postgres --format='Status: {{.State.Status}} | Health: {{.State.Health.Status}} | Uptime: {{.State.StartedAt}}'
    
    echo -e "\n${BLUE}Redis:${NC}"
    docker inspect titanium-redis --format='Status: {{.State.Status}} | Health: {{.State.Health.Status}} | Uptime: {{.State.StartedAt}}'
    
    echo -e "\n${BLUE}Titanium Engine:${NC}"
    docker inspect titanium-engine --format='Status: {{.State.Status}} | Health: {{.State.Health.Status}} | Uptime: {{.State.StartedAt}}'
fi

# Summary
print_header "Summary"

echo -e "${BLUE}Test Results:${NC}"
echo -e "  Total Checks: $TOTAL_CHECKS"
echo -e "  ${GREEN}Passed: $PASSED_CHECKS${NC}"
echo -e "  ${RED}Failed: $FAILED_CHECKS${NC}"
echo -e "  ${YELLOW}Warnings: $WARNING_CHECKS${NC}"

if [ $FAILED_CHECKS -eq 0 ]; then
    echo -e "\n${GREEN}════════════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}✓ All critical services are healthy!${NC}"
    echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}\n"
    exit 0
else
    echo -e "\n${RED}════════════════════════════════════════════════════════════${NC}"
    echo -e "${RED}✗ Some services are not healthy. Check logs:${NC}"
    echo -e "  ${YELLOW}docker compose logs${NC}"
    echo -e "${RED}════════════════════════════════════════════════════════════${NC}\n"
    exit 1
fi
