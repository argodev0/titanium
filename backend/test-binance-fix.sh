#!/bin/bash

# Test script for Binance FIX API integration with Ed25519 keys
# Usage: ./test-binance-fix.sh

export BINANCE_FIX_API_KEY='oXiZHPb4uchCVJrgS9YhSH5ldeC54YXuaOaXkWwLxwLQoQZmyCKY256PCEYgTPhg'
export BINANCE_FIX_ENDPOINT='fix-sandbox.binance.org:4009'
export BINANCE_FIX_USERNAME='binance_user'
export BINANCE_FIX_PASSWORD='binance_pass'

echo "==============================================="
echo "Binance FIX API Test Suite"
echo "==============================================="
echo ""
echo "Configuration:"
echo "  - FIX Endpoint: $BINANCE_FIX_ENDPOINT"
echo "  - API Key: ${BINANCE_FIX_API_KEY:0:10}..."
echo "  - Username: $BINANCE_FIX_USERNAME"
echo ""

# Test 1: Connect to FIX API
echo "Test 1: Connecting to Binance FIX API..."
curl -s -X POST http://localhost:3000/api/binance/fix/connect \
  -H "Content-Type: application/json" | jq '.'
echo ""

# Test 2: Check FIX connection status
echo "Test 2: Checking FIX connection status..."
curl -s -X GET http://localhost:3000/api/binance/fix/status \
  -H "Content-Type: application/json" | jq '.'
echo ""

# Test 3: Get account info via FIX
echo "Test 3: Retrieving account info via FIX API..."
curl -s -X GET http://localhost:3000/api/binance/fix/account \
  -H "Content-Type: application/json" | jq '.'
echo ""

# Test 4: Send a test order via FIX
echo "Test 4: Sending test order via FIX API..."
curl -s -X POST http://localhost:3000/api/binance/fix/order \
  -H "Content-Type: application/json" \
  -d '{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "order_type": "LIMIT",
    "quantity": 0.001,
    "price": 42000,
    "time_in_force": "GTC"
  }' | jq '.'
echo ""

echo "==============================================="
echo "Tests completed!"
echo "==============================================="
