package handler

import (
	"encoding/json"
	"net/http"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/domain"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/pkg/cache"
	"github.com/titanium-trading/backend/pkg/logger"
	"gorm.io/datatypes"
	"gorm.io/gorm"
)

type APIHandler struct {
	db             *gorm.DB
	cache          cache.Cache
	strategyEngine *engine.StrategyEngine
	eventBus       *engine.EventBus
	userRepo       repository.Repository[any]
	strategyRepo   repository.Repository[any]
	botRepo        repository.Repository[any]
	orderRepo      repository.Repository[any]
}

// NewAPIHandler creates a new API handler
func NewAPIHandler(
	db *gorm.DB,
	c cache.Cache,
	se *engine.StrategyEngine,
	eb *engine.EventBus,
	rf *repository.RepositoryFactory,
) *APIHandler {
	return &APIHandler{
		db:             db,
		cache:          c,
		strategyEngine: se,
		eventBus:       eb,
		userRepo:       rf.GetUserRepository(),
		strategyRepo:   rf.GetStrategyRepository(),
		botRepo:        rf.GetBotRepository(),
		orderRepo:      rf.GetOrderRepository(),
	}
}

// HealthCheck returns the health status
func (h *APIHandler) HealthCheck(c fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"status":  "ok",
		"message": "Titanium Trading Engine v1.0.7",
	})
}

// CreateStrategy creates a new strategy
func (h *APIHandler) CreateStrategy(c fiber.Ctx) error {
	var req struct {
		UserID      string                 `json:"user_id"`
		Name        string                 `json:"name"`
		Description string                 `json:"description"`
		LogicPrompt string                 `json:"logic_prompt"`
		Symbol      string                 `json:"symbol"`
		Timeframe   string                 `json:"timeframe"`
		Parameters  map[string]interface{} `json:"parameters"`
	}

	if err := c.Bind().Body(&req); err != nil {
		logger.Error("failed to bind request", "error", err)
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid request"})
	}

	userID, err := uuid.Parse(req.UserID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid user_id"})
	}

	strategy := &domain.Strategy{
		ID:          uuid.New(),
		UserID:      userID,
		Name:        req.Name,
		Description: req.Description,
		LogicPrompt: req.LogicPrompt,
		Symbol:      req.Symbol,
		Timeframe:   req.Timeframe,
		Parameters:  datatypes.NewJSONType(domain.JSONMap(req.Parameters)),
		Status:      "draft",
	}
	if err := h.db.Create(strategy).Error; err != nil {
		logger.Error("failed to create strategy", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to create strategy"})
	}

	logger.Info("strategy created", "strategy_id", strategy.ID, "user_id", userID)
	return c.Status(http.StatusCreated).JSON(strategy)
}

// GetStrategy retrieves a strategy by ID
func (h *APIHandler) GetStrategy(c fiber.Ctx) error {
	strategyID := c.Params("id")

	id, err := uuid.Parse(strategyID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid strategy_id"})
	}

	var strategy domain.Strategy
	if err := h.db.First(&strategy, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": "strategy not found"})
		}
		logger.Error("failed to get strategy", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to get strategy"})
	}

	return c.JSON(strategy)
}

// CreateBot creates and deploys a new bot
func (h *APIHandler) CreateBot(c fiber.Ctx) error {
	var req struct {
		UserID        string  `json:"user_id"`
		StrategyID    string  `json:"strategy_id"`
		AccountID     string  `json:"account_id"`
		Name          string  `json:"name"`
		Symbol        string  `json:"symbol"`
		OrderSize     float64 `json:"order_size"`
		Leverage      float64 `json:"leverage"`
		MaxAllocation float64 `json:"max_allocation"`
		ExecutionMode string  `json:"execution_mode"`
	}

	if err := c.Bind().Body(&req); err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid request"})
	}

	userID, _ := uuid.Parse(req.UserID)
	strategyID, _ := uuid.Parse(req.StrategyID)
	accountID, _ := uuid.Parse(req.AccountID)

	bot := &domain.Bot{
		ID:            uuid.New(),
		UserID:        userID,
		StrategyID:    strategyID,
		AccountID:     accountID,
		Name:          req.Name,
		Symbol:        req.Symbol,
		OrderSize:     req.OrderSize,
		Leverage:      req.Leverage,
		MaxAllocation: req.MaxAllocation,
		ExecutionMode: req.ExecutionMode,
		Status:        "stopped",
		TotalTrades:   0,
		TotalPnL:      0,
		ROI:           0,
		Drawdown:      0,
		SharpeRatio:   0,
	}

	if err := h.db.Create(bot).Error; err != nil {
		logger.Error("failed to create bot", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to create bot"})
	}

	// Register strategy in engine
	strategyConfig := &engine.StrategyConfig{
		Type:           "rsi_mean_reversion",
		RiskLimit:      0.02,
		PositionSize:   req.OrderSize,
		StopLoss:       0.05,
		TakeProfit:     0.10,
		MaxDrawdown:    0.15,
		MinSharpeRatio: 1.5,
	}

	h.strategyEngine.RegisterStrategy(bot.ID, req.Symbol, strategyConfig)

	logger.Info("bot created and registered", "bot_id", bot.ID, "strategy_id", strategyID)
	return c.Status(http.StatusCreated).JSON(bot)
}

// StartBot starts a bot
func (h *APIHandler) StartBot(c fiber.Ctx) error {
	botID := c.Params("id")

	id, err := uuid.Parse(botID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid bot_id"})
	}

	var bot domain.Bot
	if err := h.db.First(&bot, "id = ?", id).Error; err != nil {
		return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": "bot not found"})
	}

	bot.Status = "running"
	if err := h.db.Save(&bot).Error; err != nil {
		logger.Error("failed to update bot status", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to start bot"})
	}

	logger.Info("bot started", "bot_id", id)
	return c.JSON(fiber.Map{"message": "bot started", "bot_id": id, "status": "running"})
}

// StopBot stops a bot
func (h *APIHandler) StopBot(c fiber.Ctx) error {
	botID := c.Params("id")

	id, err := uuid.Parse(botID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid bot_id"})
	}

	var bot domain.Bot
	if err := h.db.First(&bot, "id = ?", id).Error; err != nil {
		return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": "bot not found"})
	}

	bot.Status = "stopped"
	if err := h.db.Save(&bot).Error; err != nil {
		logger.Error("failed to update bot status", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to stop bot"})
	}

	h.strategyEngine.UnregisterStrategy(id)

	logger.Info("bot stopped", "bot_id", id)
	return c.JSON(fiber.Map{"message": "bot stopped", "bot_id": id, "status": "stopped"})
}

// GetBots retrieves all bots for a user
func (h *APIHandler) GetBots(c fiber.Ctx) error {
	userID := c.Query("user_id")

	var bots []domain.Bot
	if err := h.db.Where("user_id = ?", userID).Find(&bots).Error; err != nil {
		logger.Error("failed to get bots", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to get bots"})
	}

	return c.JSON(bots)
}

// GetPortfolio retrieves portfolio information
func (h *APIHandler) GetPortfolio(c fiber.Ctx) error {
	userID := c.Query("user_id")

	id, err := uuid.Parse(userID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid user_id"})
	}

	var accounts []domain.Account
	if err := h.db.Where("user_id = ?", id).Find(&accounts).Error; err != nil {
		logger.Error("failed to get accounts", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to get portfolio"})
	}

	totalBalance := 0.0
	for _, acc := range accounts {
		totalBalance += acc.TotalBalance
	}

	return c.JSON(fiber.Map{
		"user_id":       id,
		"total_balance": totalBalance,
		"accounts":      accounts,
	})
}

// RunBacktest runs a backtest for a strategy
func (h *APIHandler) RunBacktest(c fiber.Ctx) error {
	var req struct {
		StrategyID string                 `json:"strategy_id"`
		Symbol     string                 `json:"symbol"`
		Timeframe  string                 `json:"timeframe"`
		Duration   int                    `json:"duration"`
		StartDate  string                 `json:"start_date"`
		EndDate    string                 `json:"end_date"`
		Parameters map[string]interface{} `json:"parameters"`
	}

	if err := c.Bind().Body(&req); err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid request"})
	}

	// Simulate backtest results
	result := fiber.Map{
		"strategy_id": req.StrategyID,
		"symbol":      req.Symbol,
		"timeframe":   req.Timeframe,
		"profit":      "+24.5%",
		"drawdown":    "4.2%",
		"trades":      156,
		"sharpe":      2.1,
		"roi":         24.5,
		"status":      "completed",
	}

	return c.JSON(result)
}

// GetMarketTickers retrieves current market ticker data
func (h *APIHandler) GetMarketTickers(c fiber.Ctx) error {
	_ = c.Query("symbols", "BTC/USDT,ETH/USDT,SOL/USDT")

	// Placeholder: In production, fetch from cache or database
	tickers := []fiber.Map{
		{"symbol": "BTC/USDT", "price": 43250.50, "change_24h": 2.5, "volume_24h": "25.5B"},
		{"symbol": "ETH/USDT", "price": 2280.75, "change_24h": 1.8, "volume_24h": "12.3B"},
		{"symbol": "SOL/USDT", "price": 185.42, "change_24h": 3.2, "volume_24h": "2.1B"},
	}

	return c.JSON(tickers)
}

// Helper function to marshal JSON
func mustMarshalJSON(v interface{}) []byte {
	data, _ := json.Marshal(v)
	return data
}
