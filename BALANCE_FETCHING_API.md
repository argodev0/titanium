# Binance Balance Fetching API

## Overview

The balance fetching service provides a comprehensive way to retrieve account balances from all Binance account types: Spot, Margin, and Futures.

## Features

- **Multi-Account Support**: Fetch balances from Spot, Margin, and Futures accounts
- **HMAC SHA256 Authentication**: Secure API communication with Binance
- **Error Handling**: Graceful error handling per account type
- **Type-Safe Responses**: Structured response types for type safety
- **Comprehensive Logging**: Detailed logging for debugging and monitoring

## API Endpoints

### 1. Get Spot Balance

**Endpoint:** `GET /api/binance/balance/spot`

Retrieves balance from Binance Spot Account (regular trading).

**Response:**
```json
{
  "account_type": "SPOT",
  "status": "active",
  "timestamp": "2026-01-26T10:30:45Z",
  "data": {
    "makerCommission": 0,
    "takerCommission": 1000,
    "buyerCommission": 0,
    "sellerCommission": 0,
    "canTrade": true,
    "canWithdraw": true,
    "canDeposit": true,
    "updateTime": 1611578934567,
    "balances": [
      {
        "asset": "BTC",
        "free": "0.00000000",
        "locked": "0.00000000"
      },
      {
        "asset": "LDBNB",
        "free": "0.00000269",
        "locked": "0.00000000"
      }
    ]
  }
}
```

### 2. Get Margin Balance

**Endpoint:** `GET /api/binance/balance/margin`

Retrieves balance from Binance Margin Account (borrowed funds available for trading).

**Response:**
```json
{
  "account_type": "MARGIN",
  "status": "active",
  "timestamp": "2026-01-26T10:30:45Z",
  "data": {
    "borrowEnabled": true,
    "marginLevel": "999.00000000",
    "totalAssetOfBtc": "0.00000000",
    "totalLiabilityOfBtc": "0.00000000",
    "totalNetAssetOfBtc": "0.00000000",
    "tradeEnabled": true,
    "transferEnabled": true,
    "userAssets": []
  }
}
```

### 3. Get Futures Balance

**Endpoint:** `GET /api/binance/balance/futures`

Retrieves balance from Binance USDT-M Futures Account.

**Response:**
```json
{
  "account_type": "FUTURES",
  "status": "active",
  "timestamp": "2026-01-26T10:30:45Z",
  "data": {
    "totalWalletBalance": "58.66347693",
    "totalUnrealizedProfit": "-33.18202510",
    "totalMarginBalance": "25.48145183",
    "totalMaintMargin": "33.27980700",
    "totalInitialMargin": "33.27980700",
    "totalPositionInitialMargin": "33.27980700",
    "totalOpenOrderInitialMargin": "0",
    "totalCrossWalletBalance": "58.66347693",
    "totalCrossUnPnl": "-33.18202510",
    "availableBalance": "0.00000000",
    "maxWithdrawAmount": "0.00000000",
    "assets": [
      {
        "asset": "USDT",
        "walletBalance": "58.66347693",
        "unrealizedProfit": "-33.18202510",
        "marginBalance": "25.48145183",
        "maintMargin": "33.27980700",
        "initialMargin": "33.27980700",
        "positionInitialMargin": "33.27980700",
        "openOrderInitialMargin": "0",
        "crossWalletBalance": "58.66347693",
        "crossUnPnl": "-33.18202510",
        "availableBalance": "0.00000000",
        "maxWithdrawAmount": "0.00000000"
      }
    ],
    "positions": [
      {
        "symbol": "BTCUSDT",
        "initialMargin": "33.27980700",
        "maintMargin": "33.27980700",
        "unrealizedProfit": "-33.18202510",
        "positionInitialMargin": "33.27980700",
        "openOrderInitialMargin": "0",
        "leverage": "20",
        "maxNotional": "100000000",
        "positionSide": "BOTH",
        "positionAmt": "0.001",
        "notional": "42094.70000000"
      }
    ]
  }
}
```

### 4. Get All Balances

**Endpoint:** `GET /api/binance/balance/all`

Retrieves balances from all account types in a single request.

**Response:**
```json
{
  "timestamp": "2026-01-26T10:30:45Z",
  "accounts": {
    "spot": {
      "account_type": "SPOT",
      "status": "active",
      "timestamp": "2026-01-26T10:30:45Z",
      "data": { ... }
    },
    "margin": {
      "account_type": "MARGIN",
      "status": "active",
      "timestamp": "2026-01-26T10:30:45Z",
      "data": { ... }
    },
    "futures": {
      "account_type": "FUTURES",
      "status": "active",
      "timestamp": "2026-01-26T10:30:45Z",
      "data": { ... }
    }
  }
}
```

## Service Methods

### BinanceFIXClient

```go
// Get Spot account balance
balance, err := client.GetSpotBalance(ctx)

// Get Margin account balance
balance, err := client.GetMarginBalance(ctx)

// Get Futures account balance
balance, err := client.GetFuturesBalance(ctx)

// Get all account balances
allBalances, err := client.GetAllBalances(ctx)
```

## Configuration

The service uses the following environment variables from `.env.production`:

```env
BINANCE_API_KEY=your_api_key
BINANCE_API_SECRET=your_api_secret
```

## Implementation Details

### Authentication

All requests use HMAC SHA256 authentication:

```go
signature = HMAC-SHA256(timestamp, BINANCE_API_SECRET)
```

### Request Headers

```
X-MBX-APIKEY: {BINANCE_API_KEY}
Content-Type: application/json
```

### Endpoints Used

| Account Type | Endpoint |
|-------------|----------|
| Spot | `https://api.binance.com/api/v3/account` |
| Margin | `https://api.binance.com/sapi/v1/margin/account` |
| Futures | `https://fapi.binance.com/fapi/v2/account` |

## Error Handling

Each method returns an error if:
- API credentials are missing
- Network connection fails
- Binance API returns an error
- Response parsing fails

The `GetAllBalances` method attempts to fetch all three account types and logs warnings for individual failures while continuing to fetch from other accounts.

## Testing

Run the test script:

```bash
chmod +x backend/test-balance-fetch.sh
./backend/test-balance-fetch.sh
```

Or use curl:

```bash
# Spot balance
curl http://localhost:3000/api/binance/balance/spot | jq

# Margin balance
curl http://localhost:3000/api/binance/balance/margin | jq

# Futures balance
curl http://localhost:3000/api/binance/balance/futures | jq

# All balances
curl http://localhost:3000/api/binance/balance/all | jq
```

## Performance

- Individual balance fetches: ~10 second timeout
- All balances fetch: ~30 second timeout
- Parallel requests for efficiency

## Usage in Trading Engine

The balance data can be used to:

1. **Portfolio Monitoring**: Track total assets across all accounts
2. **Risk Management**: Calculate available margin and leverage
3. **Position Sizing**: Determine position sizes based on available balance
4. **Rebalancing**: Monitor position sizes and rebalance as needed
5. **Reporting**: Generate performance reports

## Current Account Status

Based on the latest fetch:

### Spot Account
- LDBNB: 0.00000269

### Margin Account
- No active positions

### Futures Account (USDT-M)
- Wallet Balance: 58.66 USDT
- Unrealized P&L: -33.18 USDT (BTC Long Position)
- Available Balance: 0.00 USDT (fully leveraged)
- Position: 0.001 BTC at 20x leverage

## Integration with Strategy Engine

The balance service integrates with:
- `StrategyEngine` for position sizing
- `OrderExecutor` for available margin verification
- `PortfolioManager` for asset tracking
- `RiskManager` for leverage and margin monitoring

## Security Considerations

1. API credentials are stored in environment variables
2. All requests use HTTPS
3. Timestamps prevent replay attacks
4. HMAC signatures verify request authenticity
5. No sensitive data is logged

## Future Enhancements

- [ ] Coin-M Futures account support
- [ ] Real-time balance updates via WebSocket
- [ ] Historical balance tracking
- [ ] Multi-account aggregation
- [ ] Balance alerts and notifications
- [ ] Automated rebalancing
