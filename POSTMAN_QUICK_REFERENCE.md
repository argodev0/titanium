# Postman Quick Reference - Titanium APIs

## Workspace & Collection Details

```
Workspace: Titanium Trading Platform
Collection: Titanium Trading Platform - API Tests
Environment: Titanium Development
```

---

## Essential Information

| Item | Value |
|------|-------|
| Base URL | `http://localhost:8080` |
| API Version | v1 |
| Auth Type | Bearer Token (JWT) |
| Content-Type | application/json |

---

## Environment Variables to Set

```javascript
{
  "base_url": "http://localhost:8080",
  "auth_token": "your-jwt-token",
  "user_id": "1",
  "strategy_id": "from-create-response",
  "bot_id": "from-create-response"
}
```

---

## API Endpoints Quick List

### System
- `GET /api/v1/health` - Health check
- `GET /api/v1/system/status` - System status

### Portfolio
- `GET /api/v1/portfolio/balance` - Total balance
- `GET /api/v1/portfolio/balance/spot` - Spot balance
- `GET /api/v1/portfolio/balance/margin` - Margin balance
- `GET /api/v1/portfolio/balance/futures` - Futures balance
- `GET /api/v1/portfolio/holdings` - Asset holdings
- `GET /api/v1/portfolio/history` - Historical values

### Market Data
- `GET /api/v1/market/ohlc` - Candlestick data
- `GET /api/v1/market/orderbook` - Order book
- `GET /api/v1/market/trades` - Recent trades
- `GET /api/v1/market/ticker` - 24hr stats

### Strategies
- `GET /api/v1/strategies` - List user strategies
- `GET /api/v1/strategies/{id}` - Get strategy
- `POST /api/v1/strategies` - Create strategy
- `PUT /api/v1/strategies/{id}` - Update strategy
- `DELETE /api/v1/strategies/{id}` - Delete strategy
- `POST /api/v1/backtest` - Run backtest

### Bots
- `GET /api/v1/bots` - List user bots
- `GET /api/v1/bots/{id}` - Get bot
- `POST /api/v1/bots` - Create bot
- `PUT /api/v1/bots/{id}` - Update bot
- `POST /api/v1/bots/{id}/start` - Start bot
- `POST /api/v1/bots/{id}/stop` - Stop bot
- `DELETE /api/v1/bots/{id}` - Delete bot

### Orders & Positions
- `GET /api/v1/orders/open` - Open orders
- `GET /api/v1/orders/history` - Order history
- `GET /api/v1/positions/open` - Open positions
- `GET /api/v1/positions/history` - Position history

---

## Common Request Templates

### Get Balance
```http
GET {{base_url}}/api/v1/portfolio/balance?user_id={{user_id}}
Authorization: Bearer {{auth_token}}
```

### Get Market Data
```http
GET {{base_url}}/api/v1/market/ohlc?symbol=BTCUSDT&interval=1h&limit=100
Authorization: Bearer {{auth_token}}
```

### Create Strategy
```http
POST {{base_url}}/api/v1/strategies
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "user_id": "{{user_id}}",
  "name": "Strategy Name",
  "type": "mean-reversion",
  "parameters": {
    "rsi_period": 14,
    "take_profit_pct": 2.0,
    "stop_loss_pct": 1.0
  }
}
```

### Create Bot
```http
POST {{base_url}}/api/v1/bots
Authorization: Bearer {{auth_token}}
Content-Type: application/json

{
  "user_id": "{{user_id}}",
  "name": "Bot Name",
  "symbol": "BTCUSDT",
  "strategy_id": "{{strategy_id}}",
  "enabled": false
}
```

---

## Testing Checklist

- [ ] Health check passes
- [ ] Can fetch portfolio balance
- [ ] Can fetch market data
- [ ] Can create strategy
- [ ] Can run backtest
- [ ] Can create bot
- [ ] Can start/stop bot
- [ ] Can delete strategy
- [ ] Can delete bot

---

## Postman Tips

### Save Response to Variable
```javascript
pm.environment.set("strategy_id", pm.response.json().id);
pm.environment.set("bot_id", pm.response.json().id);
```

### Add Test Script
```javascript
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

pm.test("Response has id", function () {
    pm.expect(pm.response.json()).to.have.property("id");
});
```

### Debug Response
```javascript
console.log(JSON.stringify(pm.response.json(), null, 2));
```

---

## Useful Query Parameters

| Parameter | Values | Default |
|-----------|--------|---------|
| symbol | BTCUSDT, ETHUSDT, etc | BTCUSDT |
| interval | 1m, 5m, 15m, 1h, 4h, 1d | 1h |
| limit | 1-1000 | 100 |
| user_id | Any valid user ID | Required |

---

## Response Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad request |
| 401 | Unauthorized |
| 404 | Not found |
| 500 | Server error |

---

## Troubleshooting

**Connection refused?**
- Check API is running: `docker ps`
- Verify base_url in environment

**Auth failed?**
- Update auth_token in environment
- Request new token from login endpoint

**Resource not found?**
- Create the resource first
- Copy correct ID to environment variable

**CORS errors?**
- Add proper headers in request
- Check content-type matches body

---

## Documentation Links

- Full Guide: [POSTMAN_API_TESTING_GUIDE.md](POSTMAN_API_TESTING_GUIDE.md)
- Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
- Backend Implementation: [backend/](backend/)
- Strategy Forge: [STRATEGY_FORGE_DOCUMENTATION.md](STRATEGY_FORGE_DOCUMENTATION.md)

---

**Last Updated:** January 27, 2026  
**Version:** 1.0.0
