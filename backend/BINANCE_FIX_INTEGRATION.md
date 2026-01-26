# Binance FIX API Integration with Ed25519 Keys

## Overview

This document outlines the integration of Binance's FIX (Financial Information Exchange) API with the Titanium Trading Engine using Ed25519 public key cryptography for authentication.

## Configuration

The FIX API configuration is stored in `.env.production`:

```env
# Binance FIX API Configuration - Ed25519 Based
BINANCE_FIX_API_KEY=oXiZHPb4uchCVJrgS9YhSH5ldeC54YXuaOaXkWwLxwLQoQZmyCKY256PCEYgTPhg
BINANCE_FIX_ENDPOINT=fix-sandbox.binance.org:4009
BINANCE_FIX_USERNAME=binance_user
BINANCE_FIX_PASSWORD=binance_pass
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `BINANCE_FIX_API_KEY` | Ed25519-derived API key from public key | Yes |
| `BINANCE_FIX_ENDPOINT` | FIX server endpoint (host:port) | Yes |
| `BINANCE_FIX_USERNAME` | FIX session username | Yes |
| `BINANCE_FIX_PASSWORD` | FIX session password | Yes |

## API Endpoints

### 1. Connect to FIX API
**Endpoint:** `POST /api/binance/fix/connect`

Establishes a connection to the Binance FIX server.

**Response:**
```json
{
  "status": "connected",
  "message": "Successfully connected to Binance FIX API"
}
```

### 2. Get Connection Status
**Endpoint:** `GET /api/binance/fix/status`

Retrieves the current FIX connection status.

**Response:**
```json
{
  "status": "connected",
  "endpoint": "fix-sandbox.binance.org:4009",
  "api_key": "oXiZHPb4uc...",
  "timestamp": "2026-01-26T10:30:45Z"
}
```

### 3. Get Account Information
**Endpoint:** `GET /api/binance/fix/account`

Retrieves account information via FIX API.

**Response:**
```json
{
  "status": "active",
  "timestamp": "2026-01-26T10:30:45Z",
  "api_key": "oXiZHPb4uc...",
  "endpoint": "fix-sandbox.binance.org:4009",
  "connection": {
    "status": "connected",
    "endpoint": "fix-sandbox.binance.org:4009",
    "api_key": "oXiZHPb4uc...",
    "timestamp": "2026-01-26T10:30:45Z"
  }
}
```

### 4. Send Order via FIX
**Endpoint:** `POST /api/binance/fix/order`

Sends a trading order via FIX API.

**Request Body:**
```json
{
  "symbol": "BTCUSDT",
  "side": "BUY",
  "order_type": "LIMIT",
  "quantity": 0.001,
  "price": 42000,
  "time_in_force": "GTC"
}
```

**Response:**
```json
{
  "order_id": "FIX-1769464425613",
  "symbol": "BTCUSDT",
  "side": "BUY",
  "quantity": 0.001,
  "status": "submitted",
  "timestamp": "2026-01-26T10:30:45Z"
}
```

## Ed25519 Key Generation

The FIX API uses Ed25519 public key cryptography for secure authentication.

### Generate Keys
```bash
# Generate Ed25519 private key
openssl genpkey -algorithm ED25519 -out ed25519_private.pem

# Export public key
openssl pkey -in ed25519_private.pem -pubout -out ed25519_public.pem
```

### Key Material

**Public Key:**
```
-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAHTUQI/XvPR8w/8AHBJiakN6wbxaIvSCI9gjM8WGGJWI=
-----END PUBLIC KEY-----
```

**Derived API Key:**
```
oXiZHPb4uchCVJrgS9YhSH5ldeC54YXuaOaXkWwLxwLQoQZmyCKY256PCEYgTPhg
```

## FIX Protocol Details

### FIX Message Format

The FIX protocol uses tag-value pairs separated by SOH (Start of Heading, ASCII 0x01):

```
8=FIX.4.2|9=LENGTH|35=MESSAGE_TYPE|49=SENDER_ID|56=TARGET_ID|34=SEQ_NUM|52=TIMESTAMP|...
```

### Common FIX Message Types

| Type | Description |
|------|-------------|
| A | Logon |
| D | New Order Single (Market/Limit) |
| F | Order Cancel Request |
| G | Order Cancel/Replace Request |
| 1 | Logon Response |
| 8 | Execution Report |
| AE | Logon Response |

### Example FIX NewOrderSingle (Type D)

```
8=FIX.4.2
9=120
35=D
49=SENDER_ID
56=BINANCE
34=1
52=20260126-10:30:45.000
11=ORDER123
55=BTCUSDT
54=1
38=0.001
40=2
44=42000
59=0
```

## Service Implementation

The `BinanceFIXClient` service provides the following methods:

### Methods

```go
// Create new FIX client
client, err := service.NewBinanceFIXClient()

// Connect to FIX server
err := client.Connect(ctx)

// Send order
orderID, err := client.SendOrder(ctx, &service.FIXOrderRequest{...})

// Get account info
info, err := client.GetAccountInfo(ctx)

// Get connection status
status := client.GetStatus()

// Disconnect
err := client.Disconnect()
```

## Testing

Run the provided test script:

```bash
chmod +x backend/test-binance-fix.sh
./backend/test-binance-fix.sh
```

Or use curl:

```bash
# Test connection
curl -X POST http://localhost:3000/api/binance/fix/connect

# Test status
curl -X GET http://localhost:3000/api/binance/fix/status

# Test order
curl -X POST http://localhost:3000/api/binance/fix/order \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "order_type": "LIMIT",
    "quantity": 0.001,
    "price": 42000,
    "time_in_force": "GTC"
  }'
```

## Security Considerations

1. **Key Management:**
   - Keep private keys secure and never commit to version control
   - Use environment variables for API keys in production
   - Rotate keys regularly

2. **Transport Security:**
   - FIX connections should use TLS/SSL in production
   - Use BINANCE_FIX_ENDPOINT with proper certificate validation

3. **Authentication:**
   - Ed25519 signatures provide strong authentication
   - All requests must be properly signed with the private key
   - Implement message sequence number tracking for replay protection

4. **Audit Logging:**
   - Log all FIX messages for compliance
   - Track order lifecycle (submission → execution → fill)
   - Monitor connection health and reconnection attempts

## Troubleshooting

### Connection Issues

```
Error: "failed to connect to FIX endpoint"
```

**Solutions:**
- Verify endpoint is correct: `fix-sandbox.binance.org:4009`
- Check firewall/network connectivity
- Verify API key and credentials in `.env.production`

### Order Rejection

```
Error: "order execution failed"
```

**Solutions:**
- Verify symbol exists and is tradeable
- Check order size meets minimum requirements
- Ensure account has sufficient balance
- Verify price and quantity are valid

### Authentication Failure

```
Error: "Logon failed"
```

**Solutions:**
- Verify Ed25519 private key matches public key
- Check BINANCE_FIX_USERNAME and BINANCE_FIX_PASSWORD
- Ensure API key has required permissions

## References

- [Binance FIX API Documentation](https://developers.binance.com/docs/binance-spot-api-docs/fix-api)
- [FIX Protocol Specifications](https://www.fixtrading.org/)
- [Ed25519 Cryptography](https://tools.ietf.org/html/rfc8032)

## Implementation Status

- [x] Ed25519 key pair generation
- [x] FIX API configuration
- [x] FIX client initialization
- [x] Connection management
- [x] Order submission endpoints
- [x] Account information retrieval
- [ ] Full message signing with Ed25519
- [ ] TLS/SSL support
- [ ] Message sequencing and acknowledgment
- [ ] Order lifecycle tracking
- [ ] Reconnection with exponential backoff
