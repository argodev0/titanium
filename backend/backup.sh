#!/bin/bash

# Titanium Trading Engine - Backup Script
# Backs up PostgreSQL database and Redis data

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
BACKUP_DIR="${1:-./.backups}"
RETENTION_DAYS="${2:-30}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

echo -e "${BLUE}╔═══════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║    Titanium Trading Engine - Backup Script                 ║${NC}"
echo -e "${BLUE}╚═══════════════════════════════════════════════════════════╝${NC}\n"

# Check if Docker is running
if ! docker info &> /dev/null; then
    echo -e "${RED}❌ Docker daemon is not running${NC}"
    exit 1
fi

# Create backup directory
if [ ! -d "$BACKUP_DIR" ]; then
    mkdir -p "$BACKUP_DIR"
    echo -e "${GREEN}✓ Created backup directory: $BACKUP_DIR${NC}"
fi

# Backup PostgreSQL
echo -e "${YELLOW}[1/3] Backing up PostgreSQL database...${NC}"

if docker inspect titanium-postgres &> /dev/null; then
    POSTGRES_FILE="$BACKUP_DIR/postgres_${TIMESTAMP}.sql.gz"
    
    docker exec titanium-postgres pg_dump \
        -U titanium \
        -d titanium_db \
        --format=plain \
        --no-password | gzip > "$POSTGRES_FILE"
    
    POSTGRES_SIZE=$(du -h "$POSTGRES_FILE" | cut -f1)
    echo -e "${GREEN}✓ PostgreSQL backed up: $POSTGRES_FILE ($POSTGRES_SIZE)${NC}"
else
    echo -e "${YELLOW}⚠ PostgreSQL container not found, skipping${NC}"
fi

# Backup Redis
echo -e "${YELLOW}[2/3] Backing up Redis data...${NC}"

if docker inspect titanium-redis &> /dev/null; then
    REDIS_FILE="$BACKUP_DIR/redis_${TIMESTAMP}.tar.gz"
    
    docker run --rm \
        -v titanium_redis_data:/data \
        -v "$BACKUP_DIR":/backup \
        alpine tar czf /backup/redis_${TIMESTAMP}.tar.gz /data/
    
    REDIS_SIZE=$(du -h "$REDIS_FILE" | cut -f1)
    echo -e "${GREEN}✓ Redis backed up: $REDIS_FILE ($REDIS_SIZE)${NC}"
else
    echo -e "${YELLOW}⚠ Redis container not found, skipping${NC}"
fi

# Create backup manifest
echo -e "${YELLOW}[3/3] Creating backup manifest...${NC}"

MANIFEST="$BACKUP_DIR/backup_manifest_${TIMESTAMP}.txt"
cat > "$MANIFEST" << EOF
Titanium Trading Engine - Backup Manifest
Timestamp: $(date)
Retention: $RETENTION_DAYS days

Files Backed Up:
- PostgreSQL: $([ -f "$POSTGRES_FILE" ] && ls -lh "$POSTGRES_FILE" | awk '{print $9, $5}' || echo "Not backed up")
- Redis: $([ -f "$REDIS_FILE" ] && ls -lh "$REDIS_FILE" | awk '{print $9, $5}' || echo "Not backed up")

System Information:
- Docker Compose Version: $(docker compose version 2>/dev/null || echo "N/A")
- Total Backup Size: $(du -sh "$BACKUP_DIR" | awk '{print $1}')
EOF

echo -e "${GREEN}✓ Backup manifest created: $MANIFEST${NC}"

# Cleanup old backups
echo -e "${YELLOW}Cleaning up backups older than $RETENTION_DAYS days...${NC}"

CLEANUP_COUNT=0
for file in "$BACKUP_DIR"/postgres_*.sql.gz; do
    if [ -f "$file" ]; then
        if [ $(find "$file" -mtime +$RETENTION_DAYS) ]; then
            rm -f "$file"
            ((CLEANUP_COUNT++))
            echo -e "${GREEN}✓ Removed: $(basename $file)${NC}"
        fi
    fi
done

for file in "$BACKUP_DIR"/redis_*.tar.gz; do
    if [ -f "$file" ]; then
        if [ $(find "$file" -mtime +$RETENTION_DAYS) ]; then
            rm -f "$file"
            ((CLEANUP_COUNT++))
            echo -e "${GREEN}✓ Removed: $(basename $file)${NC}"
        fi
    fi
done

if [ $CLEANUP_COUNT -eq 0 ]; then
    echo -e "${YELLOW}⚠ No old backups to clean up${NC}"
fi

# Summary
echo -e "\n${GREEN}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Backup completed successfully!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}\n"

echo -e "${BLUE}Backup Summary:${NC}"
echo -e "  Location: ${GREEN}$BACKUP_DIR${NC}"
echo -e "  Files: $(ls -1 "$BACKUP_DIR" | wc -l)"
echo -e "  Total Size: $(du -sh "$BACKUP_DIR" | awk '{print $1}')"
echo -e "  Retention: ${GREEN}$RETENTION_DAYS days${NC}\n"

echo -e "${BLUE}Restore Commands:${NC}"
echo -e "  PostgreSQL:"
echo -e "    ${YELLOW}gunzip < $POSTGRES_FILE | docker exec -i titanium-postgres psql -U titanium -d titanium_db${NC}"
echo -e "  Redis:"
echo -e "    ${YELLOW}docker cp $REDIS_FILE titanium-redis:/tmp/backup.tar.gz${NC}"
echo -e "    ${YELLOW}docker exec titanium-redis tar xzf /tmp/backup.tar.gz -C /${NC}\n"

# Check total backup size and warn if too large
TOTAL_SIZE=$(du -s "$BACKUP_DIR" | awk '{print $1}')
TOTAL_SIZE_GB=$((TOTAL_SIZE / 1024 / 1024))

if [ $TOTAL_SIZE_GB -gt 100 ]; then
    echo -e "${YELLOW}⚠ Warning: Backup size is ${TOTAL_SIZE_GB}GB. Consider archiving or external storage.${NC}\n"
fi

echo -e "${GREEN}✨ Backup script completed!${NC}\n"
