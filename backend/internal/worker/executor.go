package worker

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/domain"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/logger"
	"gorm.io/gorm"
)

// OrderExecutor processes order signals and creates orders
type OrderExecutor struct {
	db       *gorm.DB
	repo     repository.Repository[any]
	eventBus *engine.EventBus
}

// NewOrderExecutor creates a new order executor
func NewOrderExecutor(db *gorm.DB, repo repository.Repository[any], eventBus *engine.EventBus) *OrderExecutor {
	return &OrderExecutor{
		db:       db,
		repo:     repo,
		eventBus: eventBus,
	}
}

// Execute processes an order signal
func (oe *OrderExecutor) Execute(ctx context.Context, signal *engine.OrderSignal) error {
	logger.Info("executing order signal", "bot_id", signal.BotID, "side", signal.Side, "quantity", signal.Quantity)

	// Get bot details
	var bot domain.Bot
	if err := oe.db.First(&bot, "id = ?", signal.BotID).Error; err != nil {
		return fmt.Errorf("failed to get bot: %w", err)
	}

	// Create order record
	// Get exchange from bot's account
	var account domain.Account
	if err := oe.db.First(&account, "id = ?", bot.AccountID).Error; err != nil {
		return fmt.Errorf("failed to fetch account: %w", err)
	}

	order := &domain.Order{
		ID:         uuid.New(),
		BotID:      signal.BotID,
		Exchange:   account.Exchange,
		Symbol:     signal.Symbol,
		Side:       signal.Side,
		OrderType:  "LIMIT",
		Quantity:   signal.Quantity,
		Price:      signal.Price,
		Status:     "pending",
		ExecutedAt: nil,
	}

	if err := oe.db.Create(order).Error; err != nil {
		return fmt.Errorf("failed to create order: %w", err)
	}

	// Publish order created event
	event := &engine.Event{
		Type: engine.EventOrderCreated,
		Data: map[string]interface{}{
			"order": order,
		},
		Source:  "order_executor",
		TraceID: order.ID.String(),
	}

	if err := oe.eventBus.Publish(ctx, event); err != nil {
		logger.Error("failed to publish order created event", "error", err)
	}

	logger.Info("order created", "order_id", order.ID, "bot_id", signal.BotID)

	return nil
}

// BacktestWorker runs strategy backtests
type BacktestWorker struct {
	db       *gorm.DB
	eventBus *engine.EventBus
}

// NewBacktestWorker creates a new backtest worker
func NewBacktestWorker(db *gorm.DB, eventBus *engine.EventBus) *BacktestWorker {
	return &BacktestWorker{
		db:       db,
		eventBus: eventBus,
	}
}

// Run executes a backtest
func (bw *BacktestWorker) Run(ctx context.Context, strategyID uuid.UUID) error {
	logger.Info("starting backtest", "strategy_id", strategyID)

	var strategy domain.Strategy
	if err := bw.db.First(&strategy, "id = ?", strategyID).Error; err != nil {
		return fmt.Errorf("strategy not found: %w", err)
	}

	// Execute backtest with historical data
	// This requires fetching candlestick data and running strategy logic
	return fmt.Errorf("backtest execution not yet implemented - requires market data service integration")

	// Once implemented, would:
	// 1. Fetch historical candlestick data from exchange or database
	// 2. Apply strategy logic to each candle
	// 3. Simulate order execution and fills
	// 4. Calculate metrics (profit, drawdown, sharpe, roi, win_rate, etc.)
	// 5. Store results in BacktestResult
	// 6. Update strategy status
}
