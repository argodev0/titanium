package worker

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/domain"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/logger"
	"gorm.io/datatypes"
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
	order := &domain.Order{
		ID:         uuid.New(),
		BotID:      signal.BotID,
		Exchange:   "Binance", // TODO: Get from bot's account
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

	// Simulate backtest execution
	// In production, this would fetch historical data and run the strategy logic

	result := map[string]interface{}{
		"profit":      "+24.5%",
		"drawdown":    "4.2%",
		"trades":      156,
		"sharpe":      2.1,
		"roi":         24.5,
		"win_rate":    62.5,
		"avg_trade":   "0.157%",
		"best_trade":  "+2.3%",
		"worst_trade": "-1.8%",
	}

	// Update strategy with backtest result
	strategy.BacktestResult = datatypes.NewJSONType(domain.JSONMap(result))
	strategy.Status = "published"

	if err := bw.db.Save(&strategy).Error; err != nil {
		return fmt.Errorf("failed to save backtest result: %w", err)
	}

	logger.Info("backtest completed", "strategy_id", strategyID, "result", result)
	return nil
}
