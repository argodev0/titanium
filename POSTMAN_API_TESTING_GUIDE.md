# Postman API Testing Guide - Titanium Trading Platform

**Date:** January 27, 2026  
**Version:** 1.0.0  
**Status:** ✅ Ready for Testing

---

## Quick Start

### 1. Import Collection
- **Collection Name:** Titanium Trading Platform - API Tests
- **Workspace:** Titanium Trading Platform
- **Collection ID:** `44128333-abfe1e6e-ab12-4bc5-b9cf-3db41e2c2f2f`

### 2. Set Environment
- **Environment Name:** Titanium Development
- **Environment ID:** `44128333-d4846600-b026-4815-9311-bf8e1c49ca6b`
- **Variables:** Pre-configured with base URL, tokens, API keys

### 3. Configure Variables
Edit the **Titanium Development** environment with your values:

```json
{
  "base_url": "http://localhost:8080",
  "auth_token": "your-jwt-token-here",
  "user_id": "1",
  "strategy_id": "strategy-uuid-here",
  "bot_id": "bot-uuid-here",
  "binance_api_key": "g1kJYSM8CgJTPqzREVX9oFYJHBgFoNKpkqE8CjDoTStOH0AuePhIaOSq49UI5KrA",
  "binance_api_secret": "sjJhFMf3CvJWhrZbE4esL0OLD7qYHrDHudq4hgIxzLaHTms9mOS3qWTtSN6TmUG4"
}
```

---

## API Endpoints Reference

### System & Health

#### 1. Health Check
```http
GET {{base_url}}/api/v1/health
```
**Purpose:** Verify API is running  
**Response:** `{"status": "healthy", "timestamp": "2026-01-27T03:22:40Z"}`

#### 2. System Status
```http
GET {{base_url}}/api/v1/system/status
```
**Purpose:** Get detailed system health and statistics  
**Response:** 
```json
{
  "status": "running",
  "uptime_seconds": 12345,
  "api_requests_total": 5000,
  "active_connections": 42
}
```

---

### Portfolio & Balance APIs

#### 3. Get Total Balance
```http
GET {{base_url}}/api/v1/portfolio/balance?user_id={{user_id}}
```
**Purpose:** Get combined balance across all account types (Spot, Margin, Futures)  
**Parameters:**
- `user_id` (required): User ID

**Response:**
```json
{
  "user_id": "1",
  "total_balance_usd": 50000.00,
  "total_balance_btc": 1.25,
  "accounts": [
    {
      "type": "spot",
      "balance_usd": 30000.00,
      "balance_btc": 0.75
    },
    {
      "type": "margin",
      "balance_usd": 15000.00,
      "balance_btc": 0.375
    },
    {
      "type": "futures",
      "balance_usd": 5000.00,
      "balance_btc": 0.125
    }
  ]
}
```

#### 4. Get Spot Balance
```http
GET {{base_url}}/api/v1/portfolio/balance/spot?user_id={{user_id}}
```
**Purpose:** Get Spot trading account balance  
**Parameters:**
- `user_id` (required): User ID

#### 5. Get Margin Balance
```http
GET {{base_url}}/api/v1/portfolio/balance/margin?user_id={{user_id}}
```
**Purpose:** Get Margin trading account balance

#### 6. Get Futures Balance
```http
GET {{base_url}}/api/v1/portfolio/balance/futures?user_id={{user_id}}
```
**Purpose:** Get Futures trading account balance

#### 7. Get Portfolio Holdings
```http
GET {{base_url}}/api/v1/portfolio/holdings?user_id={{user_id}}
```
**Purpose:** Get detailed asset holdings  
**Response:**
```json
{
  "holdings": [
    {
      "symbol": "BTC",
      "amount": 0.75,
      "value_usd": 30000.00,
      "percentage": 60.0
    },
    {
      "symbol": "ETH",
      "amount": 5.0,
      "value_usd": 15000.00,
      "percentage": 30.0
    },
    {
      "symbol": "USDT",
      "amount": 5000.0,
      "value_usd": 5000.00,
      "percentage": 10.0
    }
  ]
}
```

#### 8. Get Portfolio History
```http
GET {{base_url}}/api/v1/portfolio/history?user_id={{user_id}}&limit=30
```
**Purpose:** Get historical portfolio values  
**Parameters:**
- `user_id` (required): User ID
- `limit` (optional): Number of records (default: 30)

**Response:**
```json
{
  "history": [
    {
      "timestamp": "2026-01-27T03:00:00Z",
      "total_value_usd": 50000.00,
      "total_value_btc": 1.25
    }
  ]
}
```

---

### Market Data APIs

#### 9. Get OHLC Candles
```http
GET {{base_url}}/api/v1/market/ohlc?symbol=BTCUSDT&interval=1h&limit=100
```
**Purpose:** Get candlestick data  
**Parameters:**
- `symbol` (required): Trading pair (e.g., BTCUSDT)
- `interval` (optional): Timeframe (1m, 5m, 15m, 1h, 4h, 1d) - default: 1h
- `limit` (optional): Number of candles - default: 100

**Response:**
```json
{
  "symbol": "BTCUSDT",
  "interval": "1h",
  "candles": [
    {
      "time": 1674777600000,
      "open": 42500.00,
      "high": 43000.00,
      "low": 42300.00,
      "close": 42800.00,
      "volume": 125.5
    }
  ]
}
```

#### 10. Get Order Book
```http
GET {{base_url}}/api/v1/market/orderbook?symbol=BTCUSDT&limit=20
```
**Purpose:** Get current order book  
**Parameters:**
- `symbol` (required): Trading pair
- `limit` (optional): Depth of order book - default: 20

**Response:**
```json
{
  "symbol": "BTCUSDT",
  "timestamp": 1674777600000,
  "bids": [
    ["42800.00", "2.50"],
    ["42750.00", "3.00"]
  ],
  "asks": [
    ["42850.00", "2.50"],
    ["42900.00", "3.00"]
  ]
}
```

#### 11. Get Recent Trades
```http
GET {{base_url}}/api/v1/market/trades?symbol=BTCUSDT&limit=50
```
**Purpose:** Get recent trade data  
**Parameters:**
- `symbol` (required): Trading pair
- `limit` (optional): Number of trades - default: 50

**Response:**
```json
{
  "symbol": "BTCUSDT",
  "trades": [
    {
      "time": 1674777600000,
      "price": "42800.00",
      "quantity": "0.50",
      "side": "buy"
    }
  ]
}
```

#### 12. Get 24hr Ticker
```http
GET {{base_url}}/api/v1/market/ticker?symbol=BTCUSDT
```
**Purpose:** Get 24-hour statistics  
**Response:**
```json
{
  "symbol": "BTCUSDT",
  "price_change": "1500.00",
  "price_change_percent": "3.62",
  "high_price": "43500.00",
  "low_price": "41000.00",
  "volume": "125000.50",
  "quote_asset_volume": "5312000000.00"
}
```

---

### Strategy APIs

#### 13. Create Strategy
```http
POST {{base_url}}/api/v1/strategies
Content-Type: application/json

{
  "user_id": "{{user_id}}",
  "name": "RSI Mean Reversion",
  "type": "mean-reversion",
  "description": "Trading strategy based on RSI oversold conditions",
  "parameters": {
    "rsi_period": 14,
    "rsi_oversold": 30,
    "rsi_overbought": 70,
    "take_profit_pct": 2.0,
    "stop_loss_pct": 1.0,
    "max_position_size": 5.0,
    "daily_loss_limit": 10.0
  }
}
```

**Response:**
```json
{
  "id": "strat-uuid-12345",
  "user_id": "1",
  "name": "RSI Mean Reversion",
  "type": "mean-reversion",
  "status": "created",
  "created_at": "2026-01-27T03:22:40Z"
}
```

#### 14. Get User Strategies
```http
GET {{base_url}}/api/v1/strategies?user_id={{user_id}}
```

**Purpose:** List all strategies for a user  
**Response:**
```json
{
  "strategies": [
    {
      "id": "strat-uuid-12345",
      "name": "RSI Mean Reversion",
      "type": "mean-reversion",
      "status": "active",
      "performance": {
        "win_rate": 65,
        "roi": 24.5,
        "sharpe_ratio": 2.1
      }
    }
  ]
}
```

#### 15. Get Strategy Details
```http
GET {{base_url}}/api/v1/strategies/{{strategy_id}}
```

**Purpose:** Get detailed information about a specific strategy

#### 16. Update Strategy
```http
PUT {{base_url}}/api/v1/strategies/{{strategy_id}}
Content-Type: application/json

{
  "name": "RSI Mean Reversion v2",
  "parameters": {
    "rsi_period": 14,
    "rsi_oversold": 25,
    "rsi_overbought": 75,
    "take_profit_pct": 2.5,
    "stop_loss_pct": 1.2
  }
}
```

#### 17. Run Backtest
```http
POST {{base_url}}/api/v1/backtest
Content-Type: application/json

{
  "strategy_id": "{{strategy_id}}",
  "symbol": "BTCUSDT",
  "timeframe": "1d",
  "start_date": "2024-01-01",
  "end_date": "2024-12-31"
}
```

**Response:**
```json
{
  "backtest_id": "backtest-uuid",
  "status": "completed",
  "results": {
    "total_return": 24.5,
    "win_rate": 65,
    "sharpe_ratio": 2.1,
    "max_drawdown": 8.5,
    "total_trades": 125,
    "profitable_trades": 81
  }
}
```

#### 18. Delete Strategy
```http
DELETE {{base_url}}/api/v1/strategies/{{strategy_id}}
```

---

### Bot APIs

#### 19. Create Bot
```http
POST {{base_url}}/api/v1/bots
Content-Type: application/json

{
  "user_id": "{{user_id}}",
  "name": "BTC Trader Bot",
  "symbol": "BTCUSDT",
  "strategy_id": "{{strategy_id}}",
  "enabled": false,
  "config": {
    "trade_size": 0.1,
    "max_open_trades": 5,
    "take_profit": 2.0,
    "stop_loss": 1.0
  }
}
```

**Response:**
```json
{
  "id": "bot-uuid-12345",
  "name": "BTC Trader Bot",
  "status": "created",
  "enabled": false
}
```

#### 20. Get User Bots
```http
GET {{base_url}}/api/v1/bots?user_id={{user_id}}
```

**Purpose:** List all trading bots for a user

#### 21. Get Bot Details
```http
GET {{base_url}}/api/v1/bots/{{bot_id}}
```

#### 22. Update Bot
```http
PUT {{base_url}}/api/v1/bots/{{bot_id}}
Content-Type: application/json

{
  "name": "BTC Trader Bot v2",
  "enabled": true,
  "config": {
    "trade_size": 0.15,
    "max_open_trades": 10
  }
}
```

#### 23. Start Bot
```http
POST {{base_url}}/api/v1/bots/{{bot_id}}/start
Content-Type: application/json

{}
```

#### 24. Stop Bot
```http
POST {{base_url}}/api/v1/bots/{{bot_id}}/stop
Content-Type: application/json

{}
```

#### 25. Delete Bot
```http
DELETE {{base_url}}/api/v1/bots/{{bot_id}}
```

---

### Orders & Positions APIs

#### 26. Get Open Orders
```http
GET {{base_url}}/api/v1/orders/open?user_id={{user_id}}&symbol=BTCUSDT
```

#### 27. Get Order History
```http
GET {{base_url}}/api/v1/orders/history?user_id={{user_id}}&limit=50
```

#### 28. Get Open Positions
```http
GET {{base_url}}/api/v1/positions/open?user_id={{user_id}}
```

#### 29. Get Position History
```http
GET {{base_url}}/api/v1/positions/history?user_id={{user_id}}&limit=50
```

---

## Testing Workflow

### 1. Basic Health Check
Start with the simplest request:
1. Select **Health Check** request
2. Click **Send**
3. Verify `"status": "healthy"` in response

### 2. Test Balance Endpoints
1. Set `user_id` in environment (default: 1)
2. Send **Get Portfolio Balance** request
3. Copy `total_balance_usd` for reference
4. Test individual account types (Spot, Margin, Futures)

### 3. Test Market Data
1. Send **Get OHLC Data** request
2. Change `symbol` parameter (try ETHUSDT, BNBUSDT)
3. Test **Get Order Book** and **Get Recent Trades**
4. Verify real-time data updates

### 4. Test Strategy Management
1. Send **Create Strategy** request
2. Copy returned `strategy_id` to environment
3. Send **Get User Strategies** to verify creation
4. Send **Run Backtest** with the strategy ID
5. Review backtest results

### 5. Test Bot Management
1. Send **Create Bot** request
2. Copy returned `bot_id` to environment
3. Send **Start Bot**
4. Wait 5 seconds and send **Get Bot Details**
5. Verify status is "running"
6. Send **Stop Bot**

---

## Common Issues & Solutions

### Issue: "Authorization failed"
**Cause:** Missing or invalid auth token  
**Solution:** 
1. Ensure `auth_token` is set in environment
2. Request new token from login endpoint
3. Add Bearer token to request headers

### Issue: "User not found"
**Cause:** Invalid `user_id`  
**Solution:**
1. Verify user exists in database
2. Check correct user_id in environment
3. Create new test user if needed

### Issue: "Strategy not found"
**Cause:** Invalid `strategy_id`  
**Solution:**
1. Create new strategy first
2. Copy strategy_id from response
3. Update environment variable

### Issue: "Connection refused"
**Cause:** API server not running  
**Solution:**
1. Check server is running: `docker ps`
2. Verify base_url in environment
3. Check firewall/network connectivity

### Issue: "CORS errors"
**Cause:** Cross-origin request blocked  
**Solution:**
1. Ensure Postman is using correct headers
2. Add `Authorization: Bearer {{auth_token}}` header
3. Verify Content-Type headers match request body

---

## Performance Testing

### Load Test Single Endpoint
1. Select **Get Portfolio Balance**
2. Click **...** → **Run Collection**
3. Set iterations to 10
4. Monitor response times
5. Expected: < 200ms per request

### Full API Suite Test
1. Select **Titanium Trading Platform - API Tests**
2. Click **...** → **Run Collection**
3. Select **Titanium Development** environment
4. Set iterations to 1
5. View results summary

---

## Best Practices

### 1. Environment Management
- ✅ Keep dev, staging, production environments separate
- ✅ Never commit auth tokens to version control
- ✅ Use secret variables for sensitive data
- ✅ Rotate tokens regularly

### 2. Request Organization
- ✅ Group requests by feature (Portfolio, Market, Strategy, Bot)
- ✅ Use descriptive request names
- ✅ Add comments explaining complex requests
- ✅ Include example responses

### 3. Testing Strategy
- ✅ Test GET endpoints first (read-only)
- ✅ Then test POST endpoints (create)
- ✅ Finally test PUT/DELETE (modify)
- ✅ Verify error handling with invalid input

### 4. Documentation
- ✅ Document expected response format
- ✅ Add notes about required fields
- ✅ Include example values
- ✅ Update when API changes

---

## Collection Details

| Item | Value |
|------|-------|
| **Collection Name** | Titanium Trading Platform - API Tests |
| **Collection ID** | 44128333-abfe1e6e-ab12-4bc5-b9cf-3db41e2c2f2f |
| **Workspace** | Titanium Trading Platform (7017002a-a274-4d04-bd3a-c23d764825ad) |
| **Environment** | Titanium Development (44128333-d4846600-b026-4815-9311-bf8e1c49ca6b) |
| **Total Requests** | 8+ (extendable) |
| **Authentication** | Bearer Token (JWT) |

---

## Environment Variables

```
base_url = http://localhost:8080
auth_token = [JWT token from login]
user_id = 1
strategy_id = [UUID from create strategy]
bot_id = [UUID from create bot]
binance_api_key = g1kJYSM8CgJTPqzREVX9oFYJHBgFoNKpkqE8CjDoTStOH0AuePhIaOSq49UI5KrA
binance_api_secret = sjJhFMf3CvJWhrZbE4esL0OLD7qYHrDHudq4hgIxzLaHTms9mOS3qWTtSN6TmUG4
```

---

## Next Steps

1. ✅ Open Postman application
2. ✅ Import environment and collection
3. ✅ Set all variables
4. ✅ Run Health Check request
5. ✅ Test balance endpoints
6. ✅ Create test strategy
7. ✅ Run backtest
8. ✅ Create test bot
9. ✅ Monitor bot status
10. ✅ Review all responses

---

**Status:** ✅ Ready to Use  
**Last Updated:** January 27, 2026  
**Maintainer:** Development Team
