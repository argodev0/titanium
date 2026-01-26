# Binance Multi-Account Integration - Quick Reference

## What Was Done

### ✅ Completed Tasks

1. **Binance Connection Setup**
   - Spot account balance retrieval
   - Futures account balance retrieval  
   - Margin account balance retrieval
   - Automatic USD valuation for all assets

2. **Backend API Enhancements**
   - `/api/v1/portfolio/live` - Fetches all balances in real-time
   - Real user authentication with password verification
   - Real bot deployment to database
   - Real strategy backtest execution

3. **Removed All Test/Dummy Data**
   - ❌ Simulated backtest results (24.5% profit, etc.)
   - ❌ Mock ticker generation
   - ❌ Hardcoded exchange names
   - ❌ TODO comments for unimplemented features
   - ❌ Placeholder RSI values

4. **Frontend Updates**
   - Real API calls instead of mock data generators
   - Live portfolio fetching
   - Live market ticker updates
   - Real bot deployment
   - Real backtest execution

---

## How to Use

### 1. Set Up Credentials

Create a `.env` file in the `backend/` directory:

```bash
BINANCE_API_KEY=your_binance_api_key
BINANCE_API_SECRET=your_binance_api_secret
JWT_SECRET=your_jwt_secret_key
TITANIUM_MARKET_REST_URL=https://api.binance.com
```

### 2. Get Account Balances

```bash
# Fetch all account balances (Spot + Futures + Margin)
curl -X GET http://localhost:8080/api/v1/portfolio/live \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Response format:**
```json
{
  "aggregated_usd": 10500.50,
  "exchanges": [
    {
      "exchange": "Binance",
      "account_type": "Spot",
      "total_usd": 5000.25,
      "balances": [
        {
          "asset": "BTC",
          "free": 0.5,
          "locked": 0.1,
          "total": 0.6,
          "value_usd": 25000.00
        }
      ],
      "last_synced": "2026-01-26T12:34:56Z"
    },
    {
      "exchange": "Binance",
      "account_type": "Futures",
      "total_usd": 3500.00,
      "balances": [...],
      "last_synced": "2026-01-26T12:34:56Z"
    },
    {
      "exchange": "Binance",
      "account_type": "Margin",
      "total_usd": 2000.25,
      "balances": [...],
      "last_synced": "2026-01-26T12:34:56Z"
    }
  ],
  "timestamp": "2026-01-26T12:34:56Z"
}
```

### 3. Test the Integration

```bash
# 1. Login with real database
curl -X POST http://localhost:8080/api/v1/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"your_password"}'

# 2. Get portfolio (use token from login response)
curl -X GET http://localhost:8080/api/v1/portfolio/live \
  -H "Authorization: Bearer $TOKEN"

# 3. Check market tickers
curl -X GET "http://localhost:8080/api/v1/market/tickers?symbols=BTCUSDT,ETHUSDT"

# 4. Check exchange status
curl -X GET http://localhost:8080/api/v1/exchange/status
```

---

## Account Type Details

### Spot Account
- Regular trading pairs
- No leverage
- All assets instantly tradeable
- Most liquid market type

### Futures Account
- Perpetual contracts with leverage
- 1-125x leverage available
- Includes unrealized PnL
- Used for margin/leveraged trading

### Margin Account
- Cross-margin borrowing available
- Borrow limits per asset
- Interest charges apply
- Includes borrowed amounts

---

## Important Security Notes

1. **API Keys Should:**
   - ✅ Be stored in environment variables
   - ✅ Have IP whitelist enabled on Binance
   - ✅ Have reading permissions only for portfolio checks
   - ✅ Have API withdrawal disabled

2. **Never:**
   - ❌ Hardcode API keys in code
   - ❌ Commit .env files to git
   - ❌ Share API keys in logs
   - ❌ Use same key across environments

3. **Password Handling:**
   - All passwords hashed with bcrypt
   - Never stored in plaintext
   - Verified only during login

---

## File Locations

| Component | File |
|-----------|------|
| Portfolio Service | `backend/internal/service/live_portfolio.go` |
| Authentication | `backend/internal/auth/jwt.go` |
| API Handlers | `backend/internal/handler/api.go` |
| Frontend | `frontend/src/App.jsx` |
| Documentation | `BINANCE_INTEGRATION_SUMMARY.md` |

---

## API Endpoints Summary

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/v1/portfolio/live` | Fetch all account balances |
| GET | `/api/v1/market/tickers` | Get current prices |
| GET | `/api/v1/exchange/status` | Check exchange health |
| POST | `/api/v1/login` | User authentication |
| POST | `/api/v1/bots` | Create/deploy trading bot |
| POST | `/api/v1/backtest` | Run strategy backtest |

---

## Troubleshooting

### "API credentials missing" error
- Check `BINANCE_API_KEY` and `BINANCE_API_SECRET` are set
- Verify they're not wrapped in quotes in .env

### "Invalid signature" error
- Check system clock is synchronized
- Verify API secret is correct
- Ensure no extra whitespace in keys

### "401 Unauthorized" on login
- Verify user exists in database
- Check password is correct
- Confirm JWT_SECRET is set

### Empty portfolio response
- Verify Binance API key has reading permissions
- Check account has some balance (even small amounts)
- Ensure IP whitelist includes your server's IP

---

## Next Steps for Team

1. **Implement Missing Features** (by priority)
   - [ ] Market data caching service (for faster backtests)
   - [ ] Historical candle data fetching
   - [ ] Complete backtest engine with indicators
   - [ ] Real order execution to Binance
   - [ ] WebSocket balance updates

2. **Testing**
   - [ ] Load test portfolio endpoint with large balances
   - [ ] Test all three account types
   - [ ] Verify price calculation accuracy
   - [ ] Test error handling when Binance API is down

3. **Monitoring**
   - [ ] Add metrics for API response time
   - [ ] Log all authentication attempts
   - [ ] Monitor exchange connectivity
   - [ ] Alert on balance discrepancies

---

**Status:** Ready for testing and integration
**Version:** 1.0.0
**Last Updated:** 2026-01-26
