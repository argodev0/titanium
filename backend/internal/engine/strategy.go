package engine

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/pkg/logger"
)

// StrategyEngine manages strategy execution and signal generation
type StrategyEngine struct {
	strategies map[uuid.UUID]*StrategyWorker
	eventBus   *EventBus
	workPool   *WorkPool[*MarketDataTick]
	mu         sync.RWMutex
	done       chan struct{}
}

// NewStrategyEngine creates a new strategy engine
func NewStrategyEngine(eventBus *EventBus, maxWorkers int, bufferSize int) *StrategyEngine {
	engine := &StrategyEngine{
		strategies: make(map[uuid.UUID]*StrategyWorker),
		eventBus:   eventBus,
		workPool:   NewWorkPool[*MarketDataTick](maxWorkers, bufferSize),
		done:       make(chan struct{}),
	}

	// Subscribe to market data events
	eventBus.Subscribe(EventMarketData, engine.handleMarketData)

	return engine
}

// RegisterStrategy registers a strategy for execution
func (se *StrategyEngine) RegisterStrategy(botID uuid.UUID, symbol string, config *StrategyConfig) *StrategyWorker {
	se.mu.Lock()
	defer se.mu.Unlock()

	worker := NewStrategyWorker(botID, symbol, config, se.eventBus)
	se.strategies[botID] = worker
	logger.Info("strategy registered", "bot_id", botID, "symbol", symbol)

	return worker
}

// UnregisterStrategy removes a strategy from execution
func (se *StrategyEngine) UnregisterStrategy(botID uuid.UUID) {
	se.mu.Lock()
	defer se.mu.Unlock()

	if worker, exists := se.strategies[botID]; exists {
		worker.Stop()
		delete(se.strategies, botID)
		logger.Info("strategy unregistered", "bot_id", botID)
	}
}

// Start starts the strategy engine
func (se *StrategyEngine) Start(ctx context.Context) {
	se.workPool.Start(ctx, se.evaluateStrategy)
	logger.Info("strategy engine started")
}

// Stop stops the strategy engine
func (se *StrategyEngine) Stop() {
	se.mu.Lock()
	for _, worker := range se.strategies {
		worker.Stop()
	}
	se.mu.Unlock()

	se.workPool.Stop()
	close(se.done)
	logger.Info("strategy engine stopped")
}

// handleMarketData handles incoming market data events
func (se *StrategyEngine) handleMarketData(ctx context.Context, event *Event) error {
	tick, ok := event.Data["tick"].(*MarketDataTick)
	if !ok {
		return fmt.Errorf("invalid market data format")
	}

	// Submit to work pool for processing
	return se.workPool.Submit(tick)
}

// evaluateStrategy evaluates a market tick against all registered strategies
func (se *StrategyEngine) evaluateStrategy(ctx context.Context, tick *MarketDataTick) error {
	se.mu.RLock()
	strategies := make(map[uuid.UUID]*StrategyWorker)
	for botID, worker := range se.strategies {
		if worker.Symbol == tick.Symbol {
			strategies[botID] = worker
		}
	}
	se.mu.RUnlock()

	for botID, worker := range strategies {
		signal, err := worker.Evaluate(ctx, tick)
		if err != nil {
			logger.Error("strategy evaluation error", "bot_id", botID, "error", err)
			continue
		}

		if signal != nil {
			event := &Event{
				Type:      EventSignalGenerated,
				Timestamp: time.Now().Unix(),
				Data: map[string]interface{}{
					"signal": signal,
				},
				Source:  "strategy_engine",
				TraceID: signal.ID,
			}

			if err := se.eventBus.Publish(ctx, event); err != nil {
				logger.Error("failed to publish signal event", "bot_id", botID, "error", err)
			}
		}
	}

	return nil
}

// StrategyConfig holds strategy parameters
type StrategyConfig struct {
	Type           string                 `json:"type"`
	Parameters     map[string]interface{} `json:"parameters"`
	RiskLimit      float64                `json:"risk_limit"`
	PositionSize   float64                `json:"position_size"`
	StopLoss       float64                `json:"stop_loss"`
	TakeProfit     float64                `json:"take_profit"`
	TrailingStop   *float64               `json:"trailing_stop,omitempty"`
	MaxDrawdown    float64                `json:"max_drawdown"`
	MinSharpeRatio float64                `json:"min_sharpe_ratio"`
}

// StrategyWorker represents a single strategy instance
type StrategyWorker struct {
	BotID           uuid.UUID
	Symbol          string
	Config          *StrategyConfig
	EventBus        *EventBus
	State           *StrategyState
	mu              sync.RWMutex
	lastPrice       float64
	lastEvalTime    time.Time
	consecutiveRuns int
}

// NewStrategyWorker creates a new strategy worker
func NewStrategyWorker(botID uuid.UUID, symbol string, config *StrategyConfig, eventBus *EventBus) *StrategyWorker {
	return &StrategyWorker{
		BotID:    botID,
		Symbol:   symbol,
		Config:   config,
		EventBus: eventBus,
		State: &StrategyState{
			Trades:       0,
			TotalPnL:     0,
			ROI:          0,
			Drawdown:     0,
			SharpeRatio:  0,
			IsInPosition: false,
		},
	}
}

// Evaluate evaluates the strategy based on market data
func (sw *StrategyWorker) Evaluate(ctx context.Context, tick *MarketDataTick) (*OrderSignal, error) {
	sw.mu.Lock()
	defer sw.mu.Unlock()

	sw.lastPrice = tick.Price
	sw.lastEvalTime = time.Now()
	sw.consecutiveRuns++

	// Implement strategy logic based on type
	switch sw.Config.Type {
	case "rsi_mean_reversion":
		return sw.evaluateRSIMeanReversion(ctx, tick)
	case "macd_scalper":
		return sw.evaluateMACD(ctx, tick)
	case "bollinger_breakout":
		return sw.evaluateBolingerBreakout(ctx, tick)
	default:
		return nil, fmt.Errorf("unknown strategy type: %s", sw.Config.Type)
	}
}

// evaluateRSIMeanReversion implements RSI mean reversion logic
func (sw *StrategyWorker) evaluateRSIMeanReversion(ctx context.Context, tick *MarketDataTick) (*OrderSignal, error) {
	// Placeholder: Real implementation would calculate RSI from historical data
	// For now, returning example signal based on price

	rsiThreshold := 30.0
	if param, ok := sw.Config.Parameters["rsi_threshold"]; ok {
		if val, ok := param.(float64); ok {
			rsiThreshold = val
		}
	}

	// Simulate RSI calculation
	rsi := 50.0 // In production, calculate from price history

	if rsi < rsiThreshold && !sw.State.IsInPosition {
		// Generate buy signal
		return &OrderSignal{
			ID:        uuid.New().String(),
			BotID:     sw.BotID,
			Symbol:    sw.Symbol,
			Side:      "BUY",
			Quantity:  sw.Config.PositionSize,
			Price:     tick.Price,
			Timestamp: tick.Timestamp,
		}, nil
	}

	if rsi > 70 && sw.State.IsInPosition {
		// Generate sell signal
		return &OrderSignal{
			ID:        uuid.New().String(),
			BotID:     sw.BotID,
			Symbol:    sw.Symbol,
			Side:      "SELL",
			Quantity:  sw.Config.PositionSize,
			Price:     tick.Price,
			Timestamp: tick.Timestamp,
		}, nil
	}

	return nil, nil
}

// evaluateMACD implements MACD logic
func (sw *StrategyWorker) evaluateMACD(ctx context.Context, tick *MarketDataTick) (*OrderSignal, error) {
	// Placeholder: MACD calculation
	return nil, nil
}

// evaluateBolingerBreakout implements Bollinger Bands breakout logic
func (sw *StrategyWorker) evaluateBolingerBreakout(ctx context.Context, tick *MarketDataTick) (*OrderSignal, error) {
	// Placeholder: Bollinger Bands calculation
	return nil, nil
}

// Stop stops the strategy worker
func (sw *StrategyWorker) Stop() {
	sw.mu.Lock()
	defer sw.mu.Unlock()
	logger.Info("strategy worker stopped", "bot_id", sw.BotID)
}

// StrategyState holds the current state of a strategy
type StrategyState struct {
	Trades       int64
	TotalPnL     float64
	ROI          float64
	Drawdown     float64
	SharpeRatio  float64
	IsInPosition bool
	OpenPrice    float64
	OpenTime     time.Time
}

// UpdateMetrics updates strategy metrics
func (ss *StrategyState) UpdateMetrics(pnl float64, roi float64, drawdown float64, sharpeRatio float64) {
	ss.TotalPnL = pnl
	ss.ROI = roi
	ss.Drawdown = drawdown
	ss.SharpeRatio = sharpeRatio
}
