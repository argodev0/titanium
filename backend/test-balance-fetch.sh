#!/bin/bash

# Test script for Binance Balance Fetching API
# Fetches balances from Spot, Margin, and Futures accounts

echo "==============================================="
echo "Binance Balance Fetching Test Suite"
echo "==============================================="
echo ""

BASE_URL="http://localhost:3000/api/binance/balance"

# Test 1: Fetch Spot Balance
echo "Test 1: Fetching Spot Account Balance..."
curl -s -X GET "$BASE_URL/spot" \
  -H "Content-Type: application/json" | jq '.'
echo ""
echo "---"
echo ""

# Test 2: Fetch Margin Balance
echo "Test 2: Fetching Margin Account Balance..."
curl -s -X GET "$BASE_URL/margin" \
  -H "Content-Type: application/json" | jq '.'
echo ""
echo "---"
echo ""

# Test 3: Fetch Futures Balance
echo "Test 3: Fetching Futures Account Balance..."
curl -s -X GET "$BASE_URL/futures" \
  -H "Content-Type: application/json" | jq '.'
echo ""
echo "---"
echo ""

# Test 4: Fetch All Balances
echo "Test 4: Fetching All Account Balances..."
curl -s -X GET "$BASE_URL/all" \
  -H "Content-Type: application/json" | jq '.'
echo ""

echo "==============================================="
echo "Tests completed!"
echo "==============================================="
