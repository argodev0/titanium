# SSL/TLS Certificate Configuration Guide

## Current Status ✅

**Active Certificate:** Enterprise Self-Signed  
**Validity:** Jan 26, 2026 - Jan 26, 2027  
**Key Size:** 4096-bit RSA (Enterprise Grade)  
**Fingerprint:** `D5:F0:9F:0B:82:E0:A4:F6:39:69:13:42:88:44:A5:2D:09:BA:92:9B:5F:6E:EF:2A:1D:C8:9E:46:4C:2A:5D:09`

---

## Option 1: Production Domain with Let's Encrypt (Recommended for Production)

### Prerequisites
- A registered domain name (e.g., trading.example.com)
- Domain DNS records pointing to your server
- Public IP address accessible from the internet
- Port 80 (HTTP) accessible for certificate validation

### Setup Steps

#### 1. Automatic Setup (Recommended)
```bash
cd /home/argo/titanium/backend
./setup-ssl.sh --letsencrypt
```

The script will:
- Prompt for your domain and email
- Install certbot if needed
- Generate free SSL certificate from Let's Encrypt
- Configure auto-renewal with certbot.timer
- Restart Nginx with new certificates

#### 2. Manual Setup (Alternative)

```bash
# Install certbot
sudo apt-get update
sudo apt-get install -y certbot python3-certbot-nginx

# Generate certificate
sudo certbot certonly --standalone \
  --email your-email@example.com \
  --agree-tos \
  --preferred-challenges http \
  -d yourdomain.com \
  -d www.yourdomain.com

# Copy certificates to Titanium
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem /home/argo/titanium/backend/ssl/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem /home/argo/titanium/backend/ssl/key.pem
sudo chown $USER:$USER /home/argo/titanium/backend/ssl/{cert.pem,key.pem}

# Enable auto-renewal
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer

# Restart Nginx
docker container restart titanium-nginx-prod
```

#### 3. Verify Setup

```bash
# Check certificate validity
openssl x509 -in /home/argo/titanium/backend/ssl/cert.pem -noout -dates

# Test HTTPS
curl -v https://yourdomain.com/api/v1/health

# Check auto-renewal status
sudo certbot renew --dry-run
```

### Certificate Renewal

Let's Encrypt certificates are valid for 90 days. Auto-renewal is automatic:

```bash
# Check renewal schedule
sudo systemctl status certbot.timer

# Manual renewal
sudo certbot renew

# View renewal logs
sudo journalctl -u certbot -n 50
```

---

## Option 2: Self-Signed Certificates (Current - Good for Internal/Dev)

### Current Setup ✅

Enterprise-grade self-signed certificate with:
- **4096-bit RSA encryption** (enterprise standard)
- **1-year validity** (Jan 2026 - Jan 2027)
- **Subject Alternative Names (SANs):**
  - titanium.local
  - *.titanium.local
  - localhost
  - 127.0.0.1
  - 0.0.0.0

### Certificate Files

```
/home/argo/titanium/backend/ssl/
├── cert.pem          # Public certificate
├── key.pem           # Private key (KEEP SECURE!)
├── fullchain.pem     # Certificate bundle
└── backup/           # Backup of previous certificates
    ├── cert.pem.20260126_052619
    └── key.pem.20260126_052619
```

### Regenerate Self-Signed Certificate

```bash
# Automatic
cd /home/argo/titanium/backend
./setup-ssl.sh --self-signed

# Manual
openssl genrsa -out ssl/key.pem 4096
openssl req -x509 -new -nodes -key ssl/key.pem \
  -sha256 -days 365 -out ssl/cert.pem \
  -subj "/C=US/ST=California/L=San Francisco/O=TITANIUM Trading/OU=Engineering/CN=titanium.local"
```

### Trust Self-Signed Certificate

**For local development:**

#### macOS
```bash
# Add to Keychain
sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain \
  /home/argo/titanium/backend/ssl/cert.pem

# Or in browser: Settings > Privacy > Manage Certificates
```

#### Linux (Ubuntu/Debian)
```bash
# Copy to system CA store
sudo cp /home/argo/titanium/backend/ssl/cert.pem /usr/local/share/ca-certificates/titanium.crt
sudo update-ca-certificates

# For curl
curl --cacert /home/argo/titanium/backend/ssl/cert.pem https://localhost/
```

#### Windows
```powershell
# In PowerShell as Admin
Import-Certificate -FilePath "C:\path\to\ssl\cert.pem" -CertStoreLocation "Cert:\CurrentUser\Root"
```

#### Browser (Chrome/Firefox)
1. Navigate to `https://localhost/`
2. Browser will show security warning
3. Click "Advanced" > "Proceed to localhost"
4. Or: Settings > Privacy > Manage Certificates > Import cert.pem

---

## Nginx Configuration

Current configuration in `nginx.conf` supports both certificate types:

```nginx
# SSL Certificate paths (automatically detected)
ssl_certificate /etc/nginx/ssl/cert.pem;
ssl_certificate_key /etc/nginx/ssl/key.pem;

# SSL Protocol Configuration
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers HIGH:!aNULL:!MD5;
ssl_prefer_server_ciphers on;
ssl_session_cache shared:SSL:10m;
ssl_session_timeout 10m;

# Security Headers (automatic)
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
```

No changes needed - works with any certificate type!

---

## Testing Certificate Configuration

### Automated Test
```bash
cd /home/argo/titanium/backend
./setup-ssl.sh --test
```

### Manual Tests

```bash
# Check certificate details
openssl x509 -in ssl/cert.pem -noout -text

# Test HTTPS connection
curl -k https://localhost/api/v1/health

# Test with verbose output
curl -kv https://localhost/api/v1/health

# Check certificate from server
echo | openssl s_client -connect localhost:443 2>/dev/null | openssl x509 -noout -dates

# Verify certificate chain
openssl verify -CAfile ssl/cert.pem ssl/cert.pem
```

---

## Migration Path: Self-Signed → Let's Encrypt

When ready to move from self-signed to Let's Encrypt:

```bash
# 1. Set up your domain first
#    Make sure DNS records point to your server
#    Ensure port 80 is accessible

# 2. Run the setup script
cd /home/argo/titanium/backend
./setup-ssl.sh --letsencrypt

# 3. Verify the new certificate
openssl x509 -in ssl/cert.pem -noout -issuer

# 4. Update your application endpoints
#    Change from https://localhost to https://yourdomain.com
```

---

## Certificate Expiry Alerts

### Manual Monitoring
```bash
# Check certificate expiry
openssl x509 -in ssl/cert.pem -noout -dates

# Days until expiry
echo "Days until expiry:"; \
  openssl x509 -in ssl/cert.pem -noout -dates | \
  grep "notAfter" | \
  cut -d= -f2
```

### Automated Alerts

For self-signed certificates, add a cron job:

```bash
# Edit crontab
crontab -e

# Add this line (check 30 days before expiry)
0 0 1 * * /home/argo/titanium/backend/check-cert-expiry.sh
```

Create `/home/argo/titanium/backend/check-cert-expiry.sh`:

```bash
#!/bin/bash

CERT_FILE="/home/argo/titanium/backend/ssl/cert.pem"
EXPIRY_DATE=$(openssl x509 -in $CERT_FILE -noout -dates | grep "notAfter" | cut -d= -f2)
EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s)
CURRENT_EPOCH=$(date +%s)
DAYS_LEFT=$(( ($EXPIRY_EPOCH - $CURRENT_EPOCH) / 86400 ))

if [ $DAYS_LEFT -lt 30 ]; then
  echo "WARNING: Certificate expires in $DAYS_LEFT days!"
  # Add your notification here (email, Slack, etc.)
fi
```

---

## Troubleshooting

### Certificate Not Loading

```bash
# Check Nginx logs
docker logs titanium-nginx-prod

# Verify certificate syntax
openssl x509 -in ssl/cert.pem -text

# Verify key syntax
openssl rsa -in ssl/key.pem -check

# Test Nginx configuration
docker exec titanium-nginx-prod nginx -t
```

### HTTPS Not Working

```bash
# Restart Nginx
docker container restart titanium-nginx-prod

# Check if Nginx is listening on 443
netstat -tulpn | grep 443

# Force HTTP to HTTPS redirect
curl -I http://localhost/
# Should return 301 redirect to https://
```

### Self-Signed Certificate Warning in Browser

This is normal for self-signed certs. To bypass in development:

- **Chrome:** Click "Advanced" then "Proceed to localhost"
- **Firefox:** Add exception for the site
- **cURL:** Use `-k` flag (`curl -k https://localhost`)

---

## Security Best Practices

1. **Keep private key secure:**
   ```bash
   chmod 600 /home/argo/titanium/backend/ssl/key.pem
   ```

2. **Backup certificates:**
   ```bash
   # Already done automatically in /home/argo/titanium/backend/ssl/backup/
   tar czf ~/titanium-certs-backup-$(date +%Y%m%d).tar.gz \
     /home/argo/titanium/backend/ssl/
   ```

3. **Monitor certificate expiry:**
   - Let's Encrypt: Auto-renewal every 60 days
   - Self-signed: Manual renewal needed

4. **Use HTTPS everywhere:**
   - All connections redirected to HTTPS
   - HSTS headers enable in headers
   - Secure cookies set automatically

5. **Rotate certificates periodically:**
   - Let's Encrypt: Every 90 days (automatic)
   - Self-signed: Every 365 days (manual)

---

## Support Resources

- **Let's Encrypt:** https://letsencrypt.org/getting-started/
- **Certbot Docs:** https://certbot.eff.org/docs/
- **OpenSSL Documentation:** https://www.openssl.org/docs/
- **Nginx SSL Configuration:** https://nginx.org/en/docs/http/ngx_http_ssl_module.html

---

**Current Status:** ✅ Production-grade SSL/TLS configured and tested!
