# Freqtrade Integration Plan for Titanium Platform

**Document Version:** 1.0  
**Date:** January 26, 2026  
**Status:** Design Phase  
**Scope:** Complete Freqtrade API & Endpoint Integration

---

## Executive Summary

This document outlines a comprehensive plan to integrate Freqtrade into the Titanium Trading Platform. Freqtrade provides advanced algorithmic trading capabilities including DCA strategies, sophisticated backtesting, hyperparameter optimization, and multi-exchange support. This integration will enhance Titanium's trading engine while maintaining design consistency and current package versions.

---

## 1. Current Architecture Analysis

### 1.1 Backend Stack (Go)
```
Technology Stack:
├── Framework: Fiber v3.0-rc.3
├── Database: PostgreSQL 16 (via GORM v1.31.1)
├── Cache: Redis 7 (via redis-go/v9 v9.17.3)
├── Auth: JWT v5.3.0
├── Logger: Uber Zap v1.27.1
├── WebSocket: nhooyr.io/websocket v1.8.17
└── Go Version: 1.25.0
```

### 1.2 Frontend Stack (React)
```
Technology Stack:
├── Framework: React 18.2.0
├── Build: Vite 7.3.1
├── Routing: React Router 6.20.0
├── HTTP Client: Axios 1.6.0
├── Charts: Lightweight Charts 4.1.0
├── Icons: Lucide React 0.294.0
├── Styling: Tailwind CSS 3.3.5
└── Node.js: 18+
```

### 1.3 Current API Endpoints
- **Health Check:** `GET /health`
- **Authentication:** `POST /login`, `POST /refresh`
- **Portfolio:** `GET /portfolio/live`
- **Market Data:** `GET /tickers`, `WS /ws/market`
- **Strategies:** `GET /strategies`, `POST /strategies`, `POST /strategies/:id/backtest`
- **Bots:** `POST /bots`, `GET /bots`, `PUT /bots/:id`, `DELETE /bots/:id`
- **Orders:** `GET /orders`, `POST /orders`
- **Status:** `GET /status/exchange`, `GET /status/health`

### 1.4 Current Database Models
```
Tables:
├── users
├── portfolios
├── strategies
├── bots
├── orders
├── market_data
└── audit_logs
```

---

## 2. Freqtrade Integration Architecture

### 2.1 Freqtrade Components to Integrate

#### A. Freqtrade Core Engine
- **Strategy Framework:** Custom strategy development (ROI, stoploss, DCA)
- **Backtester:** Historical data analysis and performance metrics
- **Hyperparameter Optimizer:** Parameter tuning via Bayesian optimization

#### B. Freqtrade APIs
- **RPC API:** REST endpoint for strategy management and bot control
- **WebSocket API:** Real-time strategy events and market updates
- **Configuration API:** Dynamic strategy and bot configuration

#### C. Exchange Integrations
- Binance (USD-M & Spot via ccxt library wrapper)
- Hyperliquid (direct integration)
- Kraken, Coinbase, Bybit support

### 2.2 Integration Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Titanium Frontend (React)                    │
│            (Maintains Current Tailwind Design)                  │
└─────────────────────────────────────────────────────────────────┘
                             │
          ┌──────────────────┴──────────────────┐
          │                                     │
          ▼                                     ▼
┌──────────────────────────┐      ┌──────────────────────────┐
│  Titanium Backend (Go)   │      │  Freqtrade Backend       │
│  ┌────────────────────┐  │      │  (Python via gRPC/REST)  │
│  │ API Layer          │  │      │  ┌────────────────────┐  │
│  │ ┌────────────────┐ │  │      │  │ Strategy Engine    │  │
│  │ │ Freqtrade      │ │  │      │  │ ┌────────────────┐ │  │
│  │ │ Adapter        │◄─┼──────►│  │ │ Backtester     │ │  │
│  │ │ Handlers       │ │  │      │  │ │ Hyperopt       │ │  │
│  │ └────────────────┘ │  │      │  │ │ DCA Manager    │ │  │
│  └────────────────────┘  │      │  └────────────────┘  │  │
│  ┌────────────────────┐  │      │  ┌────────────────┐  │  │
│  │ Service Layer      │  │      │  │ Exchange Layer │  │  │
│  │ ┌────────────────┐ │  │      │  │ ┌────────────┐ │  │  │
│  │ │ Freqtrade      │ │  │      │  │ │ ccxt       │ │  │  │
│  │ │ Service        │◄─┼──────►│  │ │ Binance    │ │  │  │
│  │ │ (gRPC/REST)    │ │  │      │  │ │ Hyperliquid│ │  │  │
│  │ └────────────────┘ │  │      │  │ └────────────┘ │  │  │
│  └────────────────────┘  │      │  └────────────────┘  │  │
│  ┌────────────────────┐  │      └──────────────────────┘  │
│  │ Repository Layer   │  │                                 │
│  │ ├─ Strategies      │  │      ┌──────────────────────┐   │
│  │ ├─ Bots           │  │      │ Freqtrade Data       │   │
│  │ └─ Backtests      │  │      │ (Config Files)       │   │
│  └────────────────────┘  │      └──────────────────────┘   │
│  ┌────────────────────┐  │                                 │
│  │ Cache/DB Layer     │  │      ┌──────────────────────┐   │
│  │ ├─ PostgreSQL      │  │      │ Market Data          │   │
│  │ └─ Redis          │  │      │ (Binance/Hyper API) │   │
│  └────────────────────┘  │      └──────────────────────┘   │
└──────────────────────────┘
```

### 2.3 Communication Pattern

```
Option A: gRPC Bridge (Recommended for High Performance)
  Titanium → gRPC Server ← Freqtrade (Python process)
  
Option B: REST Wrapper (Simpler Integration)
  Titanium → HTTP → Freqtrade REST API Wrapper
  
Option C: Hybrid Approach (Flexible)
  Titanium → gRPC (critical operations) + REST (admin tasks)
```

---

## 3. Detailed Implementation Plan

### Phase 1: Infrastructure & Setup (Week 1)

#### 3.1.1 Freqtrade Service Container

**File:** `backend/docker-compose.yml` (ADD)
```yaml
freqtrade:
  image: freqtradeorg/freqtrade:latest
  container_name: freqtrade-engine
  volumes:
    - ./freqtrade/user_data:/freqtrade/user_data
    - ./freqtrade/config.json:/freqtrade/config.json
  environment:
    - FREQTRADE__TELEGRAM__ENABLED=false
    - FREQTRADE__DB_URL=postgresql://...
  ports:
    - "8080:8080"  # REST API
  networks:
    - titanium_network
```

**File:** `backend/freqtrade/config.json` (CREATE)
```json
{
  "max_open_trades": 10,
  "stake_currency": "USDT",
  "dry_run": true,
  "trading_mode": "futures",
  "margin_mode": "isolated",
  "exchange": {
    "name": "binance",
    "pair_whitelist": ["BTC/USDT", "ETH/USDT", ...],
    "ccxt_config": {},
    "ccxt_async_config": {}
  },
  "dataformat_ohlcv": "json",
  "dataformat_trades": "json",
  "telegram": {"enabled": false},
  "api_server": {
    "enabled": true,
    "listen_ip_address": "0.0.0.0",
    "listen_port": 8080,
    "username": "freqtradeapi",
    "password": "${FREQTRADE_API_PASSWORD}",
    "jwt_secret_key": "${FREQTRADE_JWT_SECRET}",
    "CORS_origins": ["http://localhost:5173", "https://yourdomain.com"]
  }
}
```

#### 3.1.2 Go Dependencies to Add

**File:** `backend/go.mod` (ADD)
```go
// Freqtrade Integration
github.com/grpc-ecosystem/grpc-gateway/v2 v2.19.1
google.golang.org/grpc v1.61.1
google.golang.org/protobuf v1.32.0
github.com/go-resty/resty/v2 v2.11.0  // HTTP client for REST fallback
```

**Commands to Run:**
```bash
cd backend
go get github.com/grpc-ecosystem/grpc-gateway/v2
go get google.golang.org/grpc
go get google.golang.org/protobuf
go get github.com/go-resty/resty/v2
go mod tidy
```

#### 3.1.3 Frontend Dependencies to Add

**File:** `frontend/package.json` (UPDATE)
```json
{
  "dependencies": {
    "@grpc-web/grpc-web": "^1.5.0",
    "@grpc-web/improbable-eng-grpc-web-fetch-transport": "^0.15.0",
    "chart.js": "^4.4.0",
    "react-chartjs-2": "^5.2.0"
  }
}
```

**Commands to Run:**
```bash
cd frontend
npm install @grpc-web/grpc-web@1.5.0
npm install @grpc-web/improbable-eng-grpc-web-fetch-transport@0.15.0
npm install chart.js@4.4.0
npm install react-chartjs-2@5.2.0
```

---

### Phase 2: Backend - Freqtrade Adapter & Service Layer (Week 2)

#### 3.2.1 Create gRPC Proto Definitions

**File:** `backend/api/freqtrade/freqtrade.proto` (CREATE)
```protobuf
syntax = "proto3";

package freqtrade;

option go_package = "github.com/titanium-trading/backend/internal/freqtrade/api";

service FreqtradeService {
  // Strategy Operations
  rpc CreateStrategy(CreateStrategyRequest) returns (StrategyResponse);
  rpc ListStrategies(Empty) returns (StrategiesResponse);
  rpc GetStrategy(StrategyIDRequest) returns (StrategyResponse);
  rpc UpdateStrategy(UpdateStrategyRequest) returns (StrategyResponse);
  rpc DeleteStrategy(StrategyIDRequest) returns (Empty);
  
  // Bot Operations
  rpc CreateBot(CreateBotRequest) returns (BotResponse);
  rpc StartBot(BotIDRequest) returns (BotStatusResponse);
  rpc StopBot(BotIDRequest) returns (BotStatusResponse);
  rpc GetBotStatus(BotIDRequest) returns (BotStatusResponse);
  
  // Backtesting
  rpc RunBacktest(BacktestRequest) returns (BacktestResponse);
  rpc GetBacktestResult(BacktestIDRequest) returns (BacktestResultResponse);
  
  // Hyperparameter Optimization
  rpc RunHyperopt(HyperoptRequest) returns (HyperoptResponse);
  rpc GetHyperoptStatus(HyperoptIDRequest) returns (HyperoptStatusResponse);
  
  // Market Data
  rpc GetMarketData(MarketDataRequest) returns (MarketDataResponse);
  rpc StreamMarketData(MarketDataRequest) returns (stream MarketDataPoint);
}

// Message Definitions
message CreateStrategyRequest {
  string name = 1;
  string description = 2;
  string strategy_code = 3;
  string exchange = 4;
  repeated string pair_whitelist = 5;
  float stake_amount = 6;
  DCAConfig dca_config = 7;
  RiskConfig risk_config = 8;
}

message StrategyResponse {
  string id = 1;
  string name = 2;
  string status = 3;
  int64 created_at = 4;
  float performance = 5;
}

message DCAConfig {
  bool enabled = 1;
  int32 dca_lookback = 2;
  repeated float dca_levels = 3;
  bool dca_buy_trigger_protection = 4;
}

message RiskConfig {
  float stoploss = 1;
  float trailing_stop = 2;
  float trailing_stop_positive = 3;
  float roi = 4;
}

message CreateBotRequest {
  string strategy_id = 1;
  string name = 2;
  string exchange = 3;
  string pair = 4;
  float stake_amount = 5;
  bool dry_run = 6;
}

message BotResponse {
  string id = 1;
  string name = 2;
  string status = 3;
  float current_pnl = 4;
  float roi = 5;
}

message BacktestRequest {
  string strategy_id = 1;
  string pair = 2;
  string timeframe = 3;
  int64 start_date = 4;
  int64 end_date = 5;
  float stake_amount = 6;
  bool enable_plot = 7;
}

message BacktestResultResponse {
  string id = 1;
  float total_profit = 2;
  float sharpe_ratio = 3;
  float max_drawdown = 4;
  int32 total_trades = 5;
  float win_rate = 6;
  string backtest_result_json = 7;
}

message HyperoptRequest {
  string strategy_id = 1;
  string pair = 2;
  int32 epochs = 3;
  string spaces = 4;  // "buy", "sell", "roi", "stoploss", "trailing"
  int64 start_date = 5;
  int64 end_date = 6;
}

message HyperoptStatusResponse {
  string id = 1;
  string status = 2;
  int32 current_epoch = 3;
  int32 total_epochs = 4;
  float best_profit = 5;
}

message Empty {}
message StrategyIDRequest { string id = 1; }
message BotIDRequest { string id = 1; }
message BacktestIDRequest { string id = 1; }
message HyperoptIDRequest { string id = 1; }
```

#### 3.2.2 Freqtrade Service Wrapper

**File:** `backend/internal/freqtrade/service.go` (CREATE)
```go
package freqtrade

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/go-resty/resty/v2"
	"github.com/titanium-trading/backend/pkg/logger"
)

type FreqtradeService struct {
	restClient *resty.Client
	grpcClient interface{} // Will be initialized if gRPC is used
	baseURL    string
	apiKey     string
}

// NewFreqtradeService creates a new Freqtrade service
func NewFreqtradeService(baseURL, apiKey string) *FreqtradeService {
	client := resty.New().
		SetBaseURL(baseURL).
		SetHeader("Authorization", fmt.Sprintf("Bearer %s", apiKey)).
		SetTimeout(30 * time.Second)

	return &FreqtradeService{
		restClient: client,
		baseURL:    baseURL,
		apiKey:     apiKey,
	}
}

// Strategy Operations
type StrategyCreateRequest struct {
	Name           string                 `json:"name"`
	Description    string                 `json:"description"`
	StrategyCode   string                 `json:"strategy_code"`
	Exchange       string                 `json:"exchange"`
	PairWhitelist  []string               `json:"pair_whitelist"`
	StakeAmount    float64                `json:"stake_amount"`
	DCAConfig      map[string]interface{} `json:"dca_config,omitempty"`
	RiskConfig     map[string]interface{} `json:"risk_config,omitempty"`
}

type StrategyResponse struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Status      string    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
	Performance float64   `json:"performance"`
}

func (fs *FreqtradeService) CreateStrategy(ctx context.Context, req StrategyCreateRequest) (*StrategyResponse, error) {
	var resp StrategyResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetBody(req).
		SetResult(&resp).
		Post("/api/v1/strategies")
	
	if err != nil {
		logger.Error("failed to create strategy", "error", err)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

func (fs *FreqtradeService) ListStrategies(ctx context.Context) ([]StrategyResponse, error) {
	var strategies []StrategyResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetResult(&strategies).
		Get("/api/v1/strategies")
	
	if err != nil {
		logger.Error("failed to list strategies", "error", err)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return strategies, nil
}

// Bot Operations
type BotCreateRequest struct {
	StrategyID string  `json:"strategy_id"`
	Name       string  `json:"name"`
	Exchange   string  `json:"exchange"`
	Pair       string  `json:"pair"`
	StakeAmount float64 `json:"stake_amount"`
	DryRun     bool    `json:"dry_run"`
}

type BotResponse struct {
	ID      string  `json:"id"`
	Name    string  `json:"name"`
	Status  string  `json:"status"`
	PNL     float64 `json:"current_pnl"`
	ROI     float64 `json:"roi"`
}

func (fs *FreqtradeService) CreateBot(ctx context.Context, req BotCreateRequest) (*BotResponse, error) {
	var resp BotResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetBody(req).
		SetResult(&resp).
		Post("/api/v1/bots")
	
	if err != nil {
		logger.Error("failed to create bot", "error", err)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

func (fs *FreqtradeService) StartBot(ctx context.Context, botID string) (*BotResponse, error) {
	var resp BotResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetResult(&resp).
		Post(fmt.Sprintf("/api/v1/bots/%s/start", botID))
	
	if err != nil {
		logger.Error("failed to start bot", "error", err, "bot_id", botID)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

func (fs *FreqtradeService) StopBot(ctx context.Context, botID string) (*BotResponse, error) {
	var resp BotResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetResult(&resp).
		Post(fmt.Sprintf("/api/v1/bots/%s/stop", botID))
	
	if err != nil {
		logger.Error("failed to stop bot", "error", err, "bot_id", botID)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

// Backtesting Operations
type BacktestRequest struct {
	StrategyID  string    `json:"strategy_id"`
	Pair        string    `json:"pair"`
	Timeframe   string    `json:"timeframe"`
	StartDate   time.Time `json:"start_date"`
	EndDate     time.Time `json:"end_date"`
	StakeAmount float64   `json:"stake_amount"`
	EnablePlot  bool      `json:"enable_plot"`
}

type BacktestResultResponse struct {
	ID                string  `json:"id"`
	TotalProfit       float64 `json:"total_profit"`
	SharpeRatio       float64 `json:"sharpe_ratio"`
	MaxDrawdown       float64 `json:"max_drawdown"`
	TotalTrades       int     `json:"total_trades"`
	WinRate           float64 `json:"win_rate"`
	BacktestResultJSON string `json:"backtest_result_json"`
}

func (fs *FreqtradeService) RunBacktest(ctx context.Context, req BacktestRequest) (*BacktestResultResponse, error) {
	var resp BacktestResultResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetBody(req).
		SetResult(&resp).
		Post("/api/v1/backtest")
	
	if err != nil {
		logger.Error("failed to run backtest", "error", err)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

// Hyperparameter Optimization
type HyperoptRequest struct {
	StrategyID string    `json:"strategy_id"`
	Pair       string    `json:"pair"`
	Epochs     int       `json:"epochs"`
	Spaces     string    `json:"spaces"`
	StartDate  time.Time `json:"start_date"`
	EndDate    time.Time `json:"end_date"`
}

type HyperoptStatusResponse struct {
	ID          string  `json:"id"`
	Status      string  `json:"status"`
	CurrentEpoch int    `json:"current_epoch"`
	TotalEpochs int    `json:"total_epochs"`
	BestProfit  float64 `json:"best_profit"`
}

func (fs *FreqtradeService) RunHyperopt(ctx context.Context, req HyperoptRequest) (*HyperoptStatusResponse, error) {
	var resp HyperoptStatusResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetBody(req).
		SetResult(&resp).
		Post("/api/v1/hyperopt")
	
	if err != nil {
		logger.Error("failed to run hyperopt", "error", err)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

func (fs *FreqtradeService) GetHyperoptStatus(ctx context.Context, hyperoptID string) (*HyperoptStatusResponse, error) {
	var resp HyperoptStatusResponse
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetResult(&resp).
		Get(fmt.Sprintf("/api/v1/hyperopt/%s", hyperoptID))
	
	if err != nil {
		logger.Error("failed to get hyperopt status", "error", err, "hyperopt_id", hyperoptID)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return &resp, nil
}

// Market Data Operations
type MarketDataRequest struct {
	Pair      string `json:"pair"`
	Timeframe string `json:"timeframe"`
	Limit     int    `json:"limit"`
}

type MarketDataPoint struct {
	Time   int64   `json:"time"`
	Open   float64 `json:"open"`
	High   float64 `json:"high"`
	Low    float64 `json:"low"`
	Close  float64 `json:"close"`
	Volume float64 `json:"volume"`
}

func (fs *FreqtradeService) GetMarketData(ctx context.Context, req MarketDataRequest) ([]MarketDataPoint, error) {
	var resp []MarketDataPoint
	
	result, err := fs.restClient.R().
		SetContext(ctx).
		SetResult(&resp).
		Get(fmt.Sprintf("/api/v1/market/%s/%s", req.Pair, req.Timeframe)).
		SetQueryParam("limit", fmt.Sprintf("%d", req.Limit))
	
	if err != nil {
		logger.Error("failed to get market data", "error", err)
		return nil, err
	}

	if !result.IsSuccess() {
		return nil, fmt.Errorf("freqtrade API error: %s", result.String())
	}

	return resp, nil
}

// Health Check
func (fs *FreqtradeService) HealthCheck(ctx context.Context) (bool, error) {
	result, err := fs.restClient.R().
		SetContext(ctx).
		Get("/api/v1/ping")
	
	if err != nil {
		logger.Error("freqtrade health check failed", "error", err)
		return false, err
	}

	return result.IsSuccess(), nil
}
```

#### 3.2.3 Freqtrade Repository Layer

**File:** `backend/internal/repository/freqtrade.go` (CREATE)
```go
package repository

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/domain"
	"gorm.io/gorm"
)

// FreqtradeStrategy represents a Freqtrade strategy in DB
type FreqtradeStrategy struct {
	ID             string                 `gorm:"primaryKey"`
	UserID         string
	Name           string
	Description    string
	StrategyCode   string `gorm:"type:text"`
	Exchange       string
	PairWhitelist  string `gorm:"type:text"` // JSON
	StakeAmount    float64
	DCAConfig      string `gorm:"type:text"` // JSON
	RiskConfig     string `gorm:"type:text"` // JSON
	Status         string
	Performance    float64
	BacktestResult string `gorm:"type:text"`
	CreatedAt      time.Time
	UpdatedAt      time.Time
}

// FreqtradeBot represents a bot instance
type FreqtradeBot struct {
	ID          string `gorm:"primaryKey"`
	UserID      string
	StrategyID  string
	Name        string
	Exchange    string
	Pair        string
	StakeAmount float64
	Status      string
	DryRun      bool
	CurrentPNL  float64
	ROI         float64
	TradesCount int
	CreatedAt   time.Time
	UpdatedAt   time.Time
	StartedAt   *time.Time
	StoppedAt   *time.Time
}

// BacktestResult represents backtest execution results
type BacktestResult struct {
	ID                string `gorm:"primaryKey"`
	UserID            string
	StrategyID        string
	BotID             *string
	Pair              string
	Timeframe         string
	StartDate         time.Time
	EndDate           time.Time
	TotalProfit       float64
	ProfitPercentage  float64
	SharpeRatio       float64
	MaxDrawdown       float64
	TotalTrades       int
	WinRate           float64
	RiskRewardRatio   float64
	ResultJSON        string `gorm:"type:text"`
	CreatedAt         time.Time
	UpdatedAt         time.Time
}

// HyperoptResult represents hyperparameter optimization results
type HyperoptResult struct {
	ID              string `gorm:"primaryKey"`
	UserID          string
	StrategyID      string
	Status          string
	CurrentEpoch    int
	TotalEpochs     int
	BestProfit      float64
	BestParams      string `gorm:"type:text"` // JSON
	BestROI         string `gorm:"type:text"` // JSON
	BestStoploss    float64
	ResultJSON      string `gorm:"type:text"`
	CreatedAt       time.Time
	UpdatedAt       time.Time
	CompletedAt     *time.Time
}

// FreqtradeStrategyRepository handles strategy persistence
type FreqtradeStrategyRepository struct {
	db *gorm.DB
}

func NewFreqtradeStrategyRepository(db *gorm.DB) *FreqtradeStrategyRepository {
	db.AutoMigrate(&FreqtradeStrategy{})
	return &FreqtradeStrategyRepository{db: db}
}

func (r *FreqtradeStrategyRepository) Create(ctx context.Context, strategy *FreqtradeStrategy) error {
	strategy.ID = uuid.New().String()
	strategy.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(strategy).Error
}

func (r *FreqtradeStrategyRepository) GetByID(ctx context.Context, id string) (*FreqtradeStrategy, error) {
	var strategy FreqtradeStrategy
	err := r.db.WithContext(ctx).First(&strategy, "id = ?", id).Error
	return &strategy, err
}

func (r *FreqtradeStrategyRepository) ListByUser(ctx context.Context, userID string) ([]FreqtradeStrategy, error) {
	var strategies []FreqtradeStrategy
	err := r.db.WithContext(ctx).Where("user_id = ?", userID).Find(&strategies).Error
	return strategies, err
}

func (r *FreqtradeStrategyRepository) Update(ctx context.Context, strategy *FreqtradeStrategy) error {
	strategy.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).Save(strategy).Error
}

func (r *FreqtradeStrategyRepository) Delete(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&FreqtradeStrategy{}, "id = ?", id).Error
}

// FreqtradeBotRepository handles bot persistence
type FreqtradeBotRepository struct {
	db *gorm.DB
}

func NewFreqtradeBotRepository(db *gorm.DB) *FreqtradeBotRepository {
	db.AutoMigrate(&FreqtradeBot{})
	return &FreqtradeBotRepository{db: db}
}

func (r *FreqtradeBotRepository) Create(ctx context.Context, bot *FreqtradeBot) error {
	bot.ID = uuid.New().String()
	bot.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(bot).Error
}

func (r *FreqtradeBotRepository) GetByID(ctx context.Context, id string) (*FreqtradeBot, error) {
	var bot FreqtradeBot
	err := r.db.WithContext(ctx).First(&bot, "id = ?", id).Error
	return &bot, err
}

func (r *FreqtradeBotRepository) ListByUser(ctx context.Context, userID string) ([]FreqtradeBot, error) {
	var bots []FreqtradeBot
	err := r.db.WithContext(ctx).Where("user_id = ?", userID).Find(&bots).Error
	return bots, err
}

func (r *FreqtradeBotRepository) Update(ctx context.Context, bot *FreqtradeBot) error {
	bot.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).Save(bot).Error
}

func (r *FreqtradeBotRepository) Delete(ctx context.Context, id string) error {
	return r.db.WithContext(ctx).Delete(&FreqtradeBot{}, "id = ?", id).Error
}

// BacktestResultRepository handles backtest result persistence
type BacktestResultRepository struct {
	db *gorm.DB
}

func NewBacktestResultRepository(db *gorm.DB) *BacktestResultRepository {
	db.AutoMigrate(&BacktestResult{})
	return &BacktestResultRepository{db: db}
}

func (r *BacktestResultRepository) Create(ctx context.Context, result *BacktestResult) error {
	result.ID = uuid.New().String()
	result.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(result).Error
}

func (r *BacktestResultRepository) GetByID(ctx context.Context, id string) (*BacktestResult, error) {
	var result BacktestResult
	err := r.db.WithContext(ctx).First(&result, "id = ?", id).Error
	return &result, err
}

func (r *BacktestResultRepository) ListByStrategy(ctx context.Context, strategyID string) ([]BacktestResult, error) {
	var results []BacktestResult
	err := r.db.WithContext(ctx).Where("strategy_id = ?", strategyID).Order("created_at DESC").Find(&results).Error
	return results, err
}

// HyperoptResultRepository handles hyperopt result persistence
type HyperoptResultRepository struct {
	db *gorm.DB
}

func NewHyperoptResultRepository(db *gorm.DB) *HyperoptResultRepository {
	db.AutoMigrate(&HyperoptResult{})
	return &HyperoptResultRepository{db: db}
}

func (r *HyperoptResultRepository) Create(ctx context.Context, result *HyperoptResult) error {
	result.ID = uuid.New().String()
	result.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(result).Error
}

func (r *HyperoptResultRepository) GetByID(ctx context.Context, id string) (*HyperoptResult, error) {
	var result HyperoptResult
	err := r.db.WithContext(ctx).First(&result, "id = ?", id).Error
	return &result, err
}

func (r *HyperoptResultRepository) Update(ctx context.Context, result *HyperoptResult) error {
	result.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).Save(result).Error
}
```

---

### Phase 3: Backend - API Handlers (Week 2)

#### 3.3.1 Freqtrade Strategy Handlers

**File:** `backend/internal/handler/freqtrade_strategies.go` (CREATE)
```go
package handler

import (
	"encoding/json"

	"github.com/gofiber/fiber/v3"
	"github.com/titanium-trading/backend/internal/freqtrade"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/logger"
)

// CreateFreqtradeStrategyRequest API request
type CreateFreqtradeStrategyRequest struct {
	Name          string                 `json:"name" validate:"required"`
	Description   string                 `json:"description"`
	StrategyCode  string                 `json:"strategy_code" validate:"required"`
	Exchange      string                 `json:"exchange" validate:"required"`
	PairWhitelist []string               `json:"pair_whitelist" validate:"required"`
	StakeAmount   float64                `json:"stake_amount" validate:"required,gt=0"`
	DCAConfig     map[string]interface{} `json:"dca_config"`
	RiskConfig    map[string]interface{} `json:"risk_config"`
}

// CreateFreqtradeStrategy creates a new Freqtrade strategy
func (h *APIHandler) CreateFreqtradeStrategy(c fiber.Ctx) error {
	userID := c.Locals("user_id").(string)

	var req CreateFreqtradeStrategyRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	// Call Freqtrade service to create strategy
	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftReq := freqtrade.StrategyCreateRequest{
		Name:          req.Name,
		Description:   req.Description,
		StrategyCode:  req.StrategyCode,
		Exchange:      req.Exchange,
		PairWhitelist: req.PairWhitelist,
		StakeAmount:   req.StakeAmount,
		DCAConfig:     req.DCAConfig,
		RiskConfig:    req.RiskConfig,
	}

	ftResp, err := ftService.CreateStrategy(c.Context(), ftReq)
	if err != nil {
		logger.Error("failed to create freqtrade strategy", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to create strategy",
		})
	}

	// Persist in local database
	dca, _ := json.Marshal(req.DCAConfig)
	risk, _ := json.Marshal(req.RiskConfig)
	pairs, _ := json.Marshal(req.PairWhitelist)

	strategy := &repository.FreqtradeStrategy{
		UserID:        userID,
		Name:          req.Name,
		Description:   req.Description,
		StrategyCode:  req.StrategyCode,
		Exchange:      req.Exchange,
		PairWhitelist: string(pairs),
		StakeAmount:   req.StakeAmount,
		DCAConfig:     string(dca),
		RiskConfig:    string(risk),
		Status:        ftResp.Status,
	}

	if err := h.strategyRepo.Create(c.Context(), strategy); err != nil {
		logger.Error("failed to persist strategy", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to persist strategy",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"id":     ftResp.ID,
		"name":   ftResp.Name,
		"status": ftResp.Status,
	})
}

// ListFreqtradeStrategies lists all user strategies
func (h *APIHandler) ListFreqtradeStrategies(c fiber.Ctx) error {
	userID := c.Locals("user_id").(string)

	strategies, err := h.strategyRepo.ListByUser(c.Context(), userID)
	if err != nil {
		logger.Error("failed to list strategies", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to list strategies",
		})
	}

	return c.JSON(fiber.Map{
		"strategies": strategies,
		"count":      len(strategies),
	})
}

// GetFreqtradeStrategy retrieves a specific strategy
func (h *APIHandler) GetFreqtradeStrategy(c fiber.Ctx) error {
	strategyID := c.Params("id")

	strategy, err := h.strategyRepo.GetByID(c.Context(), strategyID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "strategy not found",
		})
	}

	return c.JSON(strategy)
}

// UpdateFreqtradeStrategy updates a strategy
func (h *APIHandler) UpdateFreqtradeStrategy(c fiber.Ctx) error {
	strategyID := c.Params("id")

	var req CreateFreqtradeStrategyRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	strategy, err := h.strategyRepo.GetByID(c.Context(), strategyID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "strategy not found",
		})
	}

	// Update strategy fields
	strategy.Name = req.Name
	strategy.Description = req.Description
	strategy.StrategyCode = req.StrategyCode

	if err := h.strategyRepo.Update(c.Context(), strategy); err != nil {
		logger.Error("failed to update strategy", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to update strategy",
		})
	}

	return c.JSON(fiber.Map{
		"status": "updated",
		"id":     strategyID,
	})
}

// DeleteFreqtradeStrategy deletes a strategy
func (h *APIHandler) DeleteFreqtradeStrategy(c fiber.Ctx) error {
	strategyID := c.Params("id")

	if err := h.strategyRepo.Delete(c.Context(), strategyID); err != nil {
		logger.Error("failed to delete strategy", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to delete strategy",
		})
	}

	return c.JSON(fiber.Map{
		"status": "deleted",
	})
}
```

#### 3.3.2 Freqtrade Bot Handlers

**File:** `backend/internal/handler/freqtrade_bots.go` (CREATE)
```go
package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/titanium-trading/backend/internal/freqtrade"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/logger"
)

// CreateFreqtradeBotRequest API request
type CreateFreqtradeBotRequest struct {
	StrategyID  string  `json:"strategy_id" validate:"required"`
	Name        string  `json:"name" validate:"required"`
	Exchange    string  `json:"exchange" validate:"required"`
	Pair        string  `json:"pair" validate:"required"`
	StakeAmount float64 `json:"stake_amount" validate:"required,gt=0"`
	DryRun      bool    `json:"dry_run"`
}

// CreateFreqtradeBot creates and deploys a new bot
func (h *APIHandler) CreateFreqtradeBot(c fiber.Ctx) error {
	userID := c.Locals("user_id").(string)

	var req CreateFreqtradeBotRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	// Call Freqtrade service
	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftReq := freqtrade.BotCreateRequest{
		StrategyID:  req.StrategyID,
		Name:        req.Name,
		Exchange:    req.Exchange,
		Pair:        req.Pair,
		StakeAmount: req.StakeAmount,
		DryRun:      req.DryRun,
	}

	ftResp, err := ftService.CreateBot(c.Context(), ftReq)
	if err != nil {
		logger.Error("failed to create freqtrade bot", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to create bot",
		})
	}

	// Persist in local database
	bot := &repository.FreqtradeBot{
		UserID:      userID,
		StrategyID:  req.StrategyID,
		Name:        req.Name,
		Exchange:    req.Exchange,
		Pair:        req.Pair,
		StakeAmount: req.StakeAmount,
		Status:      ftResp.Status,
		DryRun:      req.DryRun,
	}

	if err := h.botRepo.Create(c.Context(), bot); err != nil {
		logger.Error("failed to persist bot", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to persist bot",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"id":        ftResp.ID,
		"name":      ftResp.Name,
		"status":    ftResp.Status,
		"exchange":  req.Exchange,
		"pair":      req.Pair,
		"dry_run":   req.DryRun,
	})
}

// StartFreqtradeBot starts a bot
func (h *APIHandler) StartFreqtradeBot(c fiber.Ctx) error {
	botID := c.Params("id")

	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftResp, err := ftService.StartBot(c.Context(), botID)
	if err != nil {
		logger.Error("failed to start bot", "error", err, "bot_id", botID)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to start bot",
		})
	}

	// Update local database
	bot, _ := h.botRepo.GetByID(c.Context(), botID)
	if bot != nil {
		bot.Status = "Running"
		h.botRepo.Update(c.Context(), bot)
	}

	return c.JSON(fiber.Map{
		"status": ftResp.Status,
		"pnl":    ftResp.PNL,
		"roi":    ftResp.ROI,
	})
}

// StopFreqtradeBot stops a bot
func (h *APIHandler) StopFreqtradeBot(c fiber.Ctx) error {
	botID := c.Params("id")

	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftResp, err := ftService.StopBot(c.Context(), botID)
	if err != nil {
		logger.Error("failed to stop bot", "error", err, "bot_id", botID)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to stop bot",
		})
	}

	// Update local database
	bot, _ := h.botRepo.GetByID(c.Context(), botID)
	if bot != nil {
		bot.Status = "Stopped"
		h.botRepo.Update(c.Context(), bot)
	}

	return c.JSON(fiber.Map{
		"status": ftResp.Status,
	})
}

// ListFreqtradeBots lists all user bots
func (h *APIHandler) ListFreqtradeBots(c fiber.Ctx) error {
	userID := c.Locals("user_id").(string)

	bots, err := h.botRepo.ListByUser(c.Context(), userID)
	if err != nil {
		logger.Error("failed to list bots", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to list bots",
		})
	}

	return c.JSON(fiber.Map{
		"bots":  bots,
		"count": len(bots),
	})
}

// GetFreqtradeBot retrieves a bot status
func (h *APIHandler) GetFreqtradeBot(c fiber.Ctx) error {
	botID := c.Params("id")

	bot, err := h.botRepo.GetByID(c.Context(), botID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "bot not found",
		})
	}

	return c.JSON(bot)
}
```

#### 3.3.3 Freqtrade Backtest Handlers

**File:** `backend/internal/handler/freqtrade_backtest.go` (CREATE)
```go
package handler

import (
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/titanium-trading/backend/internal/freqtrade"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/logger"
)

// RunBacktestRequest API request
type RunBacktestRequest struct {
	StrategyID  string    `json:"strategy_id" validate:"required"`
	Pair        string    `json:"pair" validate:"required"`
	Timeframe   string    `json:"timeframe" validate:"required"`
	StartDate   int64     `json:"start_date" validate:"required"`
	EndDate     int64     `json:"end_date" validate:"required"`
	StakeAmount float64   `json:"stake_amount" validate:"required,gt=0"`
	EnablePlot  bool      `json:"enable_plot"`
}

// RunFreqtradeBacktest runs a backtest on a strategy
func (h *APIHandler) RunFreqtradeBacktest(c fiber.Ctx) error {
	userID := c.Locals("user_id").(string)

	var req RunBacktestRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftReq := freqtrade.BacktestRequest{
		StrategyID:  req.StrategyID,
		Pair:        req.Pair,
		Timeframe:   req.Timeframe,
		StartDate:   time.UnixMilli(req.StartDate),
		EndDate:     time.UnixMilli(req.EndDate),
		StakeAmount: req.StakeAmount,
		EnablePlot:  req.EnablePlot,
	}

	ftResp, err := ftService.RunBacktest(c.Context(), ftReq)
	if err != nil {
		logger.Error("failed to run backtest", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to run backtest",
		})
	}

	// Persist result
	result := &repository.BacktestResult{
		UserID:            userID,
		StrategyID:        req.StrategyID,
		Pair:              req.Pair,
		Timeframe:         req.Timeframe,
		StartDate:         time.UnixMilli(req.StartDate),
		EndDate:           time.UnixMilli(req.EndDate),
		TotalProfit:       ftResp.TotalProfit,
		ProfitPercentage:  ftResp.TotalProfit * 100,
		SharpeRatio:       ftResp.SharpeRatio,
		MaxDrawdown:       ftResp.MaxDrawdown,
		TotalTrades:       ftResp.TotalTrades,
		WinRate:           ftResp.WinRate,
		ResultJSON:        ftResp.BacktestResultJSON,
	}

	if err := h.backtestRepo.Create(c.Context(), result); err != nil {
		logger.Error("failed to persist backtest result", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to persist backtest result",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"id":                ftResp.ID,
		"total_profit":      ftResp.TotalProfit,
		"sharpe_ratio":      ftResp.SharpeRatio,
		"max_drawdown":      ftResp.MaxDrawdown,
		"total_trades":      ftResp.TotalTrades,
		"win_rate":          ftResp.WinRate,
		"backtest_result":   ftResp.BacktestResultJSON,
	})
}

// GetBacktestResult retrieves backtest results
func (h *APIHandler) GetBacktestResult(c fiber.Ctx) error {
	backtestID := c.Params("id")

	result, err := h.backtestRepo.GetByID(c.Context(), backtestID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "backtest result not found",
		})
	}

	return c.JSON(result)
}

// ListBacktestResults lists all backtest results for a strategy
func (h *APIHandler) ListBacktestResults(c fiber.Ctx) error {
	strategyID := c.Params("strategy_id")

	results, err := h.backtestRepo.ListByStrategy(c.Context(), strategyID)
	if err != nil {
		logger.Error("failed to list backtest results", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to list backtest results",
		})
	}

	return c.JSON(fiber.Map{
		"results": results,
		"count":   len(results),
	})
}
```

#### 3.3.4 Freqtrade Hyperopt Handlers

**File:** `backend/internal/handler/freqtrade_hyperopt.go` (CREATE)
```go
package handler

import (
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/titanium-trading/backend/internal/freqtrade"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/logger"
)

// RunHyperoptRequest API request
type RunHyperoptRequest struct {
	StrategyID string  `json:"strategy_id" validate:"required"`
	Pair       string  `json:"pair" validate:"required"`
	Epochs     int     `json:"epochs" validate:"required,gt=0"`
	Spaces     string  `json:"spaces" validate:"required"` // buy,sell,roi,stoploss
	StartDate  int64   `json:"start_date" validate:"required"`
	EndDate    int64   `json:"end_date" validate:"required"`
}

// RunFreqtradeHyperopt runs hyperparameter optimization
func (h *APIHandler) RunFreqtradeHyperopt(c fiber.Ctx) error {
	userID := c.Locals("user_id").(string)

	var req RunHyperoptRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftReq := freqtrade.HyperoptRequest{
		StrategyID: req.StrategyID,
		Pair:       req.Pair,
		Epochs:     req.Epochs,
		Spaces:     req.Spaces,
		StartDate:  time.UnixMilli(req.StartDate),
		EndDate:    time.UnixMilli(req.EndDate),
	}

	ftResp, err := ftService.RunHyperopt(c.Context(), ftReq)
	if err != nil {
		logger.Error("failed to run hyperopt", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to run hyperopt",
		})
	}

	// Persist result
	result := &repository.HyperoptResult{
		UserID:       userID,
		StrategyID:   req.StrategyID,
		Status:       ftResp.Status,
		CurrentEpoch: ftResp.CurrentEpoch,
		TotalEpochs:  ftResp.TotalEpochs,
		BestProfit:   ftResp.BestProfit,
	}

	if err := h.hyperoptRepo.Create(c.Context(), result); err != nil {
		logger.Error("failed to persist hyperopt result", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to persist hyperopt result",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(fiber.Map{
		"id":               ftResp.ID,
		"status":           ftResp.Status,
		"current_epoch":    ftResp.CurrentEpoch,
		"total_epochs":     ftResp.TotalEpochs,
		"best_profit":      ftResp.BestProfit,
	})
}

// GetHyperoptStatus gets hyperopt status
func (h *APIHandler) GetHyperoptStatus(c fiber.Ctx) error {
	hyperoptID := c.Params("id")

	ftService := freqtrade.NewFreqtradeService("http://freqtrade:8080", h.freqtradeAPIKey)
	
	ftResp, err := ftService.GetHyperoptStatus(c.Context(), hyperoptID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "hyperopt not found",
		})
	}

	return c.JSON(fiber.Map{
		"id":               ftResp.ID,
		"status":           ftResp.Status,
		"current_epoch":    ftResp.CurrentEpoch,
		"total_epochs":     ftResp.TotalEpochs,
		"best_profit":      ftResp.BestProfit,
	})
}
```

#### 3.3.5 Register Routes in main.go

**File:** `backend/cmd/titanium/main.go` (ADD to route setup)
```go
// Freqtrade Routes - Protected by JWT middleware
freqtradeRoutes := app.Group("/api/v1/freqtrade", middleware.JWTMiddleware(cfg.JWT.Secret))

// Strategy Management
freqtradeRoutes.Post("/strategies", apiHandler.CreateFreqtradeStrategy)
freqtradeRoutes.Get("/strategies", apiHandler.ListFreqtradeStrategies)
freqtradeRoutes.Get("/strategies/:id", apiHandler.GetFreqtradeStrategy)
freqtradeRoutes.Put("/strategies/:id", apiHandler.UpdateFreqtradeStrategy)
freqtradeRoutes.Delete("/strategies/:id", apiHandler.DeleteFreqtradeStrategy)

// Bot Management
freqtradeRoutes.Post("/bots", apiHandler.CreateFreqtradeBot)
freqtradeRoutes.Get("/bots", apiHandler.ListFreqtradeBots)
freqtradeRoutes.Get("/bots/:id", apiHandler.GetFreqtradeBot)
freqtradeRoutes.Post("/bots/:id/start", apiHandler.StartFreqtradeBot)
freqtradeRoutes.Post("/bots/:id/stop", apiHandler.StopFreqtradeBot)

// Backtesting
freqtradeRoutes.Post("/backtest", apiHandler.RunFreqtradeBacktest)
freqtradeRoutes.Get("/backtest/:id", apiHandler.GetBacktestResult)
freqtradeRoutes.Get("/strategies/:strategy_id/backtests", apiHandler.ListBacktestResults)

// Hyperparameter Optimization
freqtradeRoutes.Post("/hyperopt", apiHandler.RunFreqtradeHyperopt)
freqtradeRoutes.Get("/hyperopt/:id", apiHandler.GetHyperoptStatus)
```

---

### Phase 4: Frontend - UI Integration (Week 3)

#### 3.4.1 Create Freqtrade API Client

**File:** `frontend/src/api/freqtradeClient.js` (CREATE)
```javascript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api/v1/freqtrade';

const freqtradeClient = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

// Add auth token to requests
freqtradeClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const FreqtradeAPI = {
  // Strategies
  createStrategy: (data) =>
    freqtradeClient.post('/strategies', data),
  listStrategies: () =>
    freqtradeClient.get('/strategies'),
  getStrategy: (id) =>
    freqtradeClient.get(`/strategies/${id}`),
  updateStrategy: (id, data) =>
    freqtradeClient.put(`/strategies/${id}`, data),
  deleteStrategy: (id) =>
    freqtradeClient.delete(`/strategies/${id}`),

  // Bots
  createBot: (data) =>
    freqtradeClient.post('/bots', data),
  listBots: () =>
    freqtradeClient.get('/bots'),
  getBot: (id) =>
    freqtradeClient.get(`/bots/${id}`),
  startBot: (id) =>
    freqtradeClient.post(`/bots/${id}/start`),
  stopBot: (id) =>
    freqtradeClient.post(`/bots/${id}/stop`),

  // Backtesting
  runBacktest: (data) =>
    freqtradeClient.post('/backtest', data),
  getBacktestResult: (id) =>
    freqtradeClient.get(`/backtest/${id}`),
  listBacktestResults: (strategyId) =>
    freqtradeClient.get(`/strategies/${strategyId}/backtests`),

  // Hyperparameter Optimization
  runHyperopt: (data) =>
    freqtradeClient.post('/hyperopt', data),
  getHyperoptStatus: (id) =>
    freqtradeClient.get(`/hyperopt/${id}`),
};
```

#### 3.4.2 Add Freqtrade UI Sections to App.jsx

**File:** `frontend/src/App.jsx` (ADD new sections while maintaining current design)

This will include:
- **Freqtrade Strategies Tab**: List and manage custom strategies with DCA configuration
- **Advanced Backtesting Tab**: Enhanced backtest UI with detailed charts (maintain lightweight-charts)
- **Hyperopt Tab**: Hyperparameter optimization monitor
- **Bot Management Enhancements**: Status updates from Freqtrade engine

---

### Phase 5: Database Migrations (Week 1-2)

#### 3.5.1 Add Freqtrade Tables Migration

**File:** `backend/migrations/002_freqtrade_schema.sql` (CREATE)
```sql
-- Freqtrade Strategies Table
CREATE TABLE freqtrade_strategies (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  strategy_code TEXT NOT NULL,
  exchange VARCHAR(100),
  pair_whitelist TEXT,  -- JSON array
  stake_amount DECIMAL(20, 8),
  dca_config TEXT,      -- JSON
  risk_config TEXT,     -- JSON
  status VARCHAR(50),
  performance DECIMAL(10, 2),
  backtest_result TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_created (user_id, created_at)
);

-- Freqtrade Bots Table
CREATE TABLE freqtrade_bots (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  strategy_id VARCHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  exchange VARCHAR(100),
  pair VARCHAR(50),
  stake_amount DECIMAL(20, 8),
  status VARCHAR(50),
  dry_run BOOLEAN DEFAULT false,
  current_pnl DECIMAL(20, 8),
  roi DECIMAL(10, 4),
  trades_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP NULL,
  stopped_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (strategy_id) REFERENCES freqtrade_strategies(id),
  INDEX idx_user_created (user_id, created_at),
  INDEX idx_status (status)
);

-- Backtest Results Table
CREATE TABLE backtest_results (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  strategy_id VARCHAR(36) NOT NULL,
  bot_id VARCHAR(36),
  pair VARCHAR(50),
  timeframe VARCHAR(10),
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  total_profit DECIMAL(20, 8),
  profit_percentage DECIMAL(10, 4),
  sharpe_ratio DECIMAL(10, 4),
  max_drawdown DECIMAL(10, 4),
  total_trades INT,
  win_rate DECIMAL(10, 4),
  risk_reward_ratio DECIMAL(10, 4),
  result_json TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (strategy_id) REFERENCES freqtrade_strategies(id),
  FOREIGN KEY (bot_id) REFERENCES freqtrade_bots(id),
  INDEX idx_strategy_created (strategy_id, created_at)
);

-- Hyperopt Results Table
CREATE TABLE hyperopt_results (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  strategy_id VARCHAR(36) NOT NULL,
  status VARCHAR(50),
  current_epoch INT,
  total_epochs INT,
  best_profit DECIMAL(20, 8),
  best_params TEXT,     -- JSON
  best_roi TEXT,        -- JSON
  best_stoploss DECIMAL(10, 4),
  result_json TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (strategy_id) REFERENCES freqtrade_strategies(id),
  INDEX idx_strategy_created (strategy_id, created_at)
);

-- Add indexes for queries
CREATE INDEX idx_backtest_strategy_pair ON backtest_results(strategy_id, pair);
CREATE INDEX idx_hyperopt_status_strategy ON hyperopt_results(status, strategy_id);
```

---

## 4. API Endpoint Reference

### 4.1 Freqtrade Strategy Endpoints

```
POST   /api/v1/freqtrade/strategies
GET    /api/v1/freqtrade/strategies
GET    /api/v1/freqtrade/strategies/:id
PUT    /api/v1/freqtrade/strategies/:id
DELETE /api/v1/freqtrade/strategies/:id
```

**Example Request - Create Strategy:**
```bash
POST /api/v1/freqtrade/strategies
{
  "name": "RSI Mean Reversion Pro",
  "description": "Advanced RSI strategy with DCA",
  "strategy_code": "class RSIMeanReversionPro(IStrategy): ...",
  "exchange": "binance",
  "pair_whitelist": ["BTC/USDT", "ETH/USDT"],
  "stake_amount": 100.0,
  "dca_config": {
    "enabled": true,
    "dca_lookback": 100,
    "dca_levels": [0.9, 0.85, 0.80],
    "dca_buy_trigger_protection": true
  },
  "risk_config": {
    "stoploss": -0.10,
    "trailing_stop": true,
    "trailing_stop_positive": 0.01,
    "roi": "0: 0.100"
  }
}
```

### 4.2 Freqtrade Bot Endpoints

```
POST   /api/v1/freqtrade/bots
GET    /api/v1/freqtrade/bots
GET    /api/v1/freqtrade/bots/:id
POST   /api/v1/freqtrade/bots/:id/start
POST   /api/v1/freqtrade/bots/:id/stop
```

### 4.3 Backtesting Endpoints

```
POST   /api/v1/freqtrade/backtest
GET    /api/v1/freqtrade/backtest/:id
GET    /api/v1/freqtrade/strategies/:strategy_id/backtests
```

### 4.4 Hyperopt Endpoints

```
POST   /api/v1/freqtrade/hyperopt
GET    /api/v1/freqtrade/hyperopt/:id
```

---

## 5. Package Version Management

### 5.1 Latest Package Versions (No Downgrades)

**Go Backend:**
```
github.com/gofiber/fiber/v3 v3.0.0-rc.3          ✓ Latest RC
github.com/golang-jwt/jwt/v5 v5.3.0               ✓ Latest
google.golang.org/grpc v1.61.1                    ✓ Latest
google.golang.org/protobuf v1.32.0                ✓ Latest
github.com/go-resty/resty/v2 v2.11.0              ✓ Latest
gorm.io/gorm v1.31.1                              ✓ Latest
```

**Node.js Frontend:**
```
react 18.2.0                                       ✓ Latest
react-dom 18.2.0                                   ✓ Latest
vite 7.3.1                                         ✓ Latest
react-router-dom 6.20.0                            ✓ Latest
axios 1.6.0                                        ✓ Latest (1.x line)
tailwindcss 3.3.5                                  ✓ Latest (3.x)
@grpc-web/grpc-web 1.5.0                           ✓ Latest
chart.js 4.4.0                                     ✓ Latest
```

---

## 6. Implementation Timeline

| Phase | Week | Components | Status |
|-------|------|-----------|--------|
| 1 | Week 1 | Infrastructure, Docker, Dependencies | Planned |
| 2 | Week 2 | Backend Service Layer, Handlers | Planned |
| 3 | Week 2-3 | API Routes, Error Handling | Planned |
| 4 | Week 3 | Frontend UI Sections, Integration | Planned |
| 5 | Week 3-4 | Testing, Documentation, Deployment | Planned |

---

## 7. File Structure Summary

```
backend/
├── internal/
│   ├── freqtrade/
│   │   ├── service.go                    # Freqtrade API wrapper
│   │   └── api/
│   │       └── freqtrade.proto           # gRPC definitions
│   ├── handler/
│   │   ├── freqtrade_strategies.go       # Strategy handlers
│   │   ├── freqtrade_bots.go             # Bot handlers
│   │   ├── freqtrade_backtest.go         # Backtest handlers
│   │   └── freqtrade_hyperopt.go         # Hyperopt handlers
│   └── repository/
│       └── freqtrade.go                  # Data models & persistence
├── freqtrade/
│   ├── config.json                       # Freqtrade configuration
│   └── user_data/
│       ├── strategies/                   # Custom strategy files
│       └── backtest/                     # Backtest results
└── migrations/
    └── 002_freqtrade_schema.sql          # DB schema

frontend/
├── src/
│   ├── api/
│   │   └── freqtradeClient.js            # Freqtrade API client
│   ├── components/
│   │   ├── FreqtradeStrategies.jsx       # Strategy UI
│   │   ├── FreqtradeBacktest.jsx         # Backtest UI
│   │   ├── FreqtradeHyperopt.jsx         # Hyperopt UI
│   │   └── FreqtradeBots.jsx             # Bot management UI
│   └── App.jsx                           # Updated with new tabs
```

---

## 8. Key Integration Points

### 8.1 Authentication Flow
```
User Login → JWT Token → All Freqtrade API requests carry token → Backend validates → Forwards to Freqtrade service
```

### 8.2 Data Flow
```
Frontend Form Input → HTTP POST → Backend Handler → Service Layer → Freqtrade API → Response → Local DB Persist → Return to Frontend
```

### 8.3 Real-time Updates
```
Bot Running → Freqtrade generates events → WebSocket stream → Frontend listens → Update UI in real-time
```

---

## 9. Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Freqtrade downtime | Health check endpoint, graceful fallback to dry-run |
| API rate limits | Implement request queuing and caching |
| Data sync issues | Transaction-based persistence with rollback |
| Performance overhead | gRPC for critical paths, caching strategy |

---

## 10. Testing Strategy

1. **Unit Tests:** Service layer and handlers
2. **Integration Tests:** Freqtrade API mocking
3. **E2E Tests:** Full workflow from UI to backtesting
4. **Load Testing:** Concurrent bot execution
5. **Security Testing:** JWT validation, API key protection

---

## Next Steps

1. ✅ Review and approve this plan
2. Setup Freqtrade container and configuration
3. Implement backend service layer and handlers
4. Create database migrations
5. Build frontend UI components
6. Integration testing
7. Production deployment

---

**Prepared by:** GitHub Copilot  
**For:** Titanium Trading Platform  
**Scope:** Complete Freqtrade Integration
