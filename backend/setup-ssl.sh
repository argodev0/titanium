#!/bin/bash

# TITANIUM Production SSL/TLS Certificate Setup Script
# This script generates production-grade SSL/TLS certificates

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SSL_DIR="$SCRIPT_DIR/ssl"
BACKUP_DIR="$SSL_DIR/backup"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║     TITANIUM Production SSL/TLS Certificate Setup              ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
echo

# Function to backup existing certificates
backup_existing_certs() {
    if [ -f "$SSL_DIR/cert.pem" ] || [ -f "$SSL_DIR/key.pem" ]; then
        echo -e "${YELLOW}[*] Backing up existing certificates...${NC}"
        mkdir -p "$BACKUP_DIR"
        TIMESTAMP=$(date +%Y%m%d_%H%M%S)
        [ -f "$SSL_DIR/cert.pem" ] && cp "$SSL_DIR/cert.pem" "$BACKUP_DIR/cert.pem.$TIMESTAMP"
        [ -f "$SSL_DIR/key.pem" ] && cp "$SSL_DIR/key.pem" "$BACKUP_DIR/key.pem.$TIMESTAMP"
        echo -e "${GREEN}[✓] Backup created in $BACKUP_DIR${NC}"
    fi
}

# Function to generate Let's Encrypt certificates
setup_letsencrypt() {
    echo -e "${BLUE}[→] Setting up Let's Encrypt certificates...${NC}"
    echo
    read -p "Enter your domain name (e.g., example.com): " DOMAIN
    read -p "Enter your email for Let's Encrypt: " EMAIL
    
    if [ -z "$DOMAIN" ] || [ -z "$EMAIL" ]; then
        echo -e "${RED}[✗] Domain and email are required${NC}"
        return 1
    fi
    
    # Check if certbot is available
    if ! command -v certbot &> /dev/null; then
        echo -e "${YELLOW}[!] Certbot not found. Installing...${NC}"
        if command -v apt-get &> /dev/null; then
            sudo apt-get update
            sudo apt-get install -y certbot python3-certbot-nginx
        elif command -v yum &> /dev/null; then
            sudo yum install -y certbot python3-certbot-nginx
        else
            echo -e "${RED}[✗] Cannot install certbot. Please install manually.${NC}"
            return 1
        fi
    fi
    
    echo -e "${YELLOW}[!] Stopping Nginx for certificate generation...${NC}"
    docker container stop titanium-nginx-prod || true
    
    echo -e "${BLUE}[→] Generating Let's Encrypt certificate...${NC}"
    sudo certbot certonly --standalone \
        --email "$EMAIL" \
        --agree-tos \
        --non-interactive \
        --preferred-challenges http \
        -d "$DOMAIN"
    
    if [ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
        echo -e "${GREEN}[✓] Certificate generated successfully${NC}"
        echo -e "${BLUE}[→] Copying certificates to SSL directory...${NC}"
        
        backup_existing_certs
        sudo cp "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" "$SSL_DIR/cert.pem"
        sudo cp "/etc/letsencrypt/live/$DOMAIN/privkey.pem" "$SSL_DIR/key.pem"
        sudo chown "$USER:$USER" "$SSL_DIR/cert.pem" "$SSL_DIR/key.pem"
        
        echo -e "${GREEN}[✓] Certificates copied to $SSL_DIR${NC}"
        
        # Setup auto-renewal
        echo -e "${BLUE}[→] Setting up auto-renewal...${NC}"
        sudo systemctl enable certbot.timer
        sudo systemctl start certbot.timer
        echo -e "${GREEN}[✓] Auto-renewal enabled${NC}"
    else
        echo -e "${RED}[✗] Certificate generation failed${NC}"
        return 1
    fi
}

# Function to generate self-signed certificate (enterprise grade)
setup_self_signed() {
    echo -e "${BLUE}[→] Generating enterprise-grade self-signed certificate...${NC}"
    echo
    
    # Generate CSR config
    cat > "$SSL_DIR/csr.conf" << 'EOF'
[req]
default_bits = 4096
prompt = no
default_md = sha256
distinguished_name = req_distinguished_name
x509_extensions = v3_req

[req_distinguished_name]
countryName = US
stateOrProvinceName = California
localityName = San Francisco
organizationName = TITANIUM Trading
organizationalUnitName = Engineering
commonName = titanium.local
emailAddress = admin@titanium.local

[v3_req]
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = titanium.local
DNS.2 = *.titanium.local
DNS.3 = localhost
IP.1 = 127.0.0.1
IP.2 = 0.0.0.0
EOF

    backup_existing_certs
    
    echo -e "${BLUE}[→] Generating RSA private key (4096-bit)...${NC}"
    openssl genrsa -out "$SSL_DIR/key.pem" 4096
    
    echo -e "${BLUE}[→] Generating certificate signing request...${NC}"
    openssl req -new -key "$SSL_DIR/key.pem" \
        -out "$SSL_DIR/csr.pem" \
        -config "$SSL_DIR/csr.conf"
    
    echo -e "${BLUE}[→] Generating self-signed certificate (365 days validity)...${NC}"
    openssl req -x509 -new -nodes -key "$SSL_DIR/key.pem" \
        -sha256 -days 365 \
        -out "$SSL_DIR/cert.pem" \
        -extensions v3_req \
        -config "$SSL_DIR/csr.conf"
    
    # Verify certificate
    echo -e "${BLUE}[→] Verifying certificate...${NC}"
    openssl x509 -in "$SSL_DIR/cert.pem" -text -noout | grep -E "Public Key|Subject:|Not Before|Not After|DNS:" || true
    
    # Cleanup
    rm -f "$SSL_DIR/csr.pem" "$SSL_DIR/csr.conf"
    
    echo -e "${GREEN}[✓] Self-signed certificate generated successfully${NC}"
}

# Function to create certificate bundle
create_bundle() {
    echo -e "${BLUE}[→] Creating certificate bundle...${NC}"
    
    # Create combined certificate for systems that need fullchain
    if [ -f "$SSL_DIR/cert.pem" ]; then
        cp "$SSL_DIR/cert.pem" "$SSL_DIR/fullchain.pem"
        echo -e "${GREEN}[✓] Certificate bundle created${NC}"
    fi
}

# Function to display certificate info
display_cert_info() {
    echo
    echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║           Certificate Information                              ║${NC}"
    echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
    echo
    
    if [ -f "$SSL_DIR/cert.pem" ]; then
        echo -e "${YELLOW}Subject:${NC}"
        openssl x509 -in "$SSL_DIR/cert.pem" -noout -subject | sed 's/subject=/  /'
        echo
        
        echo -e "${YELLOW}Issuer:${NC}"
        openssl x509 -in "$SSL_DIR/cert.pem" -noout -issuer | sed 's/issuer=/  /'
        echo
        
        echo -e "${YELLOW}Validity:${NC}"
        openssl x509 -in "$SSL_DIR/cert.pem" -noout -dates | sed 's/notBefore=/  Valid from: /; s/notAfter=/  Valid until: /'
        echo
        
        echo -e "${YELLOW}Public Key Size:${NC}"
        openssl x509 -in "$SSL_DIR/cert.pem" -noout -text | grep "Public-Key:" | sed 's/^[[:space:]]*/  /'
        echo
        
        echo -e "${YELLOW}SHA256 Fingerprint:${NC}"
        openssl x509 -in "$SSL_DIR/cert.pem" -noout -fingerprint -sha256 | sed 's/SHA256 Fingerprint=/  /'
        echo
    fi
}

# Function to restart Nginx
restart_nginx() {
    echo -e "${BLUE}[→] Restarting Nginx with new certificates...${NC}"
    docker container restart titanium-nginx-prod
    sleep 3
    
    if docker container inspect titanium-nginx-prod --format='{{.State.Running}}' | grep -q true; then
        echo -e "${GREEN}[✓] Nginx restarted successfully${NC}"
    else
        echo -e "${RED}[✗] Nginx failed to restart. Check logs:${NC}"
        docker logs titanium-nginx-prod | tail -20
        return 1
    fi
}

# Function to test certificate
test_certificate() {
    echo -e "${BLUE}[→] Testing certificate configuration...${NC}"
    echo
    
    # Wait for Nginx to be ready
    sleep 2
    
    # Test HTTPS connection
    echo -e "${YELLOW}Testing HTTPS connection...${NC}"
    if curl -s -k --max-time 5 https://localhost/api/v1/health > /dev/null 2>&1; then
        echo -e "${GREEN}[✓] HTTPS connection successful${NC}"
    else
        echo -e "${RED}[✗] HTTPS connection failed${NC}"
        return 1
    fi
    
    # Test certificate details
    echo
    echo -e "${YELLOW}Certificate details from server:${NC}"
    echo "Q" | openssl s_client -connect localhost:443 2>/dev/null | openssl x509 -noout -text | grep -E "Subject:|Not Before|Not After" | head -5
}

# Main menu
main_menu() {
    echo
    echo -e "${BLUE}Select certificate type:${NC}"
    echo "  1) Let's Encrypt (for production domain)"
    echo "  2) Self-signed (for localhost/internal use)"
    echo "  3) Exit"
    echo
    read -p "Enter your choice [1-3]: " choice
    
    case $choice in
        1)
            setup_letsencrypt
            ;;
        2)
            setup_self_signed
            ;;
        3)
            echo -e "${BLUE}Exiting...${NC}"
            exit 0
            ;;
        *)
            echo -e "${RED}Invalid choice. Please try again.${NC}"
            main_menu
            ;;
    esac
}

# Main execution
mkdir -p "$SSL_DIR"

if [ "$1" == "--letsencrypt" ]; then
    setup_letsencrypt
elif [ "$1" == "--self-signed" ]; then
    setup_self_signed
elif [ "$1" == "--test" ]; then
    test_certificate
    exit 0
else
    main_menu
fi

# Post-setup
echo
create_bundle
display_cert_info
restart_nginx
test_certificate

echo
echo -e "${GREEN}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║          SSL/TLS Configuration Complete!                       ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════════════╝${NC}"
echo
echo -e "${YELLOW}Certificate files:${NC}"
echo "  Public:  $SSL_DIR/cert.pem"
echo "  Private: $SSL_DIR/key.pem"
echo "  Bundle:  $SSL_DIR/fullchain.pem"
echo
echo -e "${YELLOW}Access your application:${NC}"
echo "  https://localhost/"
echo
echo -e "${YELLOW}Certificate renewal:${NC}"
if command -v certbot &> /dev/null && [ -d "/etc/letsencrypt/live" ]; then
    echo "  Auto-renewal: Enabled (certbot.timer)"
    echo "  Manual renewal: sudo certbot renew"
else
    echo "  Renewal: Manual (replace cert.pem and key.pem when expired)"
fi
echo
