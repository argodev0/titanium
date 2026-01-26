package handler

import (
	"context"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/auth"
	"github.com/titanium-trading/backend/internal/domain"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/internal/service"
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
	marketRestURL  string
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
		marketRestURL:  getMarketRestURL(),
	}
}

// HealthCheck returns the health status
func (h *APIHandler) HealthCheck(c fiber.Ctx) error {
	return c.JSON(fiber.Map{
		"status":  "ok",
		"message": "Titanium Trading Engine v1.0.7",
	})
}

// DebugStatus returns detailed debug information
func (h *APIHandler) DebugStatus(c fiber.Ctx) error {
	// Get database stats
	sqlDB, dbErr := h.db.DB()
	var dbStats interface{}
	if dbErr == nil {
		stats := sqlDB.Stats()
		dbStats = fiber.Map{
			"open_connections": stats.OpenConnections,
			"in_use":           stats.InUse,
			"idle":             stats.Idle,
			"max_open":         stats.MaxOpenConnections,
			"wait_count":       stats.WaitCount,
			"wait_duration":    stats.WaitDuration.String(),
		}
	} else {
		dbStats = fiber.Map{"error": dbErr.Error()}
	}

	// Get cache status
	cacheStatus := "unknown"
	if h.cache != nil {
		cacheStatus = "connected"
	}

	// Get event bus stats
	eventBusStats := fiber.Map{}
	if h.eventBus != nil {
		eventBusStats = fiber.Map{
			"status": "running",
		}
	}

	// Get strategy engine stats
	strategyStats := fiber.Map{}
	if h.strategyEngine != nil {
		strategyStats = fiber.Map{
			"status": "running",
		}
	}

	return c.JSON(fiber.Map{
		"status":          "ok",
		"version":         "1.0.7",
		"debug":           true,
		"timestamp":       time.Now().UTC().Format(time.RFC3339),
		"database":        dbStats,
		"cache":           cacheStatus,
		"event_bus":       eventBusStats,
		"strategy_engine": strategyStats,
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

// GetLivePortfolio retrieves balances directly from configured exchanges.
func (h *APIHandler) GetLivePortfolio(c fiber.Ctx) error {
	ctx, cancel := context.WithTimeout(context.Background(), 12*time.Second)
	defer cancel()

	portfolio, err := service.FetchLivePortfolio(ctx)
	if err != nil {
		logger.Error("failed to fetch live portfolio", "error", err)
		return c.Status(http.StatusBadGateway).JSON(fiber.Map{"error": "failed to fetch live balances", "details": err.Error()})
	}

	return c.JSON(portfolio)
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

	// Validate strategy exists
	id, err := uuid.Parse(req.StrategyID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": "invalid strategy_id"})
	}

	var strategy domain.Strategy
	if err := h.db.First(&strategy, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": "strategy not found"})
		}
		logger.Error("failed to get strategy", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": "failed to retrieve strategy"})
	}

	// Execute backtest via strategy engine
	backtestID := uuid.New()
	result, err := h.strategyEngine.RunBacktest(req.Symbol, req.Timeframe, strategy, backtestID)
	if err != nil {
		logger.Error("backtest failed", "error", err, "strategy_id", id)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error":       "backtest execution failed",
			"details":     err.Error(),
			"backtest_id": backtestID.String(),
		})
	}

	logger.Info("backtest completed", "strategy_id", id, "symbol", req.Symbol)
	return c.JSON(result)
}

// GetMarketTickers retrieves current market ticker data
func (h *APIHandler) GetMarketTickers(c fiber.Ctx) error {
	symbolParam := c.Query("symbols")
	var symbols []string
	if symbolParam != "" {
		parts := strings.Split(symbolParam, ",")
		for _, p := range parts {
			trimmed := strings.TrimSpace(p)
			if trimmed != "" {
				symbols = append(symbols, strings.ToUpper(strings.ReplaceAll(trimmed, "/", "")))
			}
		}
	}

	if len(symbols) == 0 {
		symbols = []string{"BTCUSDT", "ETHUSDT", "SOLUSDT", "AVAXUSDT", "LINKUSDT", "NEARUSDT"}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 8*time.Second)
	defer cancel()

	tickers, err := service.FetchMarketTickers(ctx, h.marketRestURL, symbols)
	if err != nil {
		logger.Error("failed to fetch live tickers", "error", err)
		return c.Status(http.StatusBadGateway).JSON(fiber.Map{"error": "failed to fetch market tickers", "details": err.Error()})
	}

	return c.JSON(tickers)
}

func getMarketRestURL() string {
	url := strings.TrimSuffix(os.Getenv("TITANIUM_MARKET_REST_URL"), "/")
	if url == "" {
		url = "https://api.binance.com"
	}
	return url
}

// GetExchangeStatus returns the status of all configured exchanges
func (h *APIHandler) GetExchangeStatus(c fiber.Ctx) error {
	statusService := service.NewExchangeStatusService()
	response := statusService.CheckAll()
	return c.JSON(response)
}

// LoginRequest represents a login request
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginResponse represents a login response
type LoginResponse struct {
	Token     string `json:"token"`
	UserID    string `json:"user_id"`
	Username  string `json:"username"`
	Email     string `json:"email"`
	ExpiresAt string `json:"expires_at"`
}

// Login handles user authentication
func (h *APIHandler) Login(c fiber.Ctx) error {
	var req LoginRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	if req.Email == "" || req.Password == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "email and password required",
		})
	}

	// Validate user against database
	var user domain.User
	if err := h.db.Where("email = ?", req.Email).First(&user).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
				"error": "invalid email or password",
			})
		}
		logger.Error("failed to fetch user", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "authentication failed",
		})
	}

	// Verify password
	if !auth.VerifyPassword(user.PasswordHash, req.Password) {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error": "invalid email or password",
		})
	}

	// Generate token
	jwtService := auth.NewJWTService()
	token, err := jwtService.GenerateToken(
		user.ID.String(),
		user.Email,
		strings.Split(user.Email, "@")[0],
		"user",
	)
	if err != nil {
		logger.Error("failed to generate token", "error", err)
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": "failed to generate token",
		})
	}

	return c.JSON(LoginResponse{
		Token:     token,
		UserID:    user.ID.String(),
		Username:  strings.Split(user.Email, "@")[0],
		Email:     user.Email,
		ExpiresAt: time.Now().Add(24 * time.Hour).Format(time.RFC3339),
	})
}

// RefreshTokenRequest represents a token refresh request
type RefreshTokenRequest struct {
	Token string `json:"token"`
}

// RefreshToken generates a new token from an existing valid token
func (h *APIHandler) RefreshToken(c fiber.Ctx) error {
	var req RefreshTokenRequest
	if err := c.Bind().Body(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "invalid request",
		})
	}

	jwtService := auth.NewJWTService()
	newToken, err := jwtService.RefreshToken(req.Token)
	if err != nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error": "failed to refresh token: " + err.Error(),
		})
	}

	return c.JSON(LoginResponse{
		Token:     newToken,
		ExpiresAt: time.Now().Add(24 * time.Hour).Format(time.RFC3339),
	})
}

// GetSpotBalance retrieves balance from Binance Spot Account via REST API
func (h *APIHandler) GetSpotBalance(c fiber.Ctx) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	balance, err := service.FetchSpotBalance(ctx)
	if err != nil {
		logger.Error("failed to get spot balance", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error":   "failed to retrieve spot balance",
			"details": err.Error(),
		})
	}

	logger.Info("Spot balance retrieved")
	return c.JSON(balance)
}

// GetMarginBalance retrieves balance from Binance Margin Account via REST API
func (h *APIHandler) GetMarginBalance(c fiber.Ctx) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	balance, err := service.FetchMarginBalance(ctx)
	if err != nil {
		logger.Error("failed to get margin balance", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error":   "failed to retrieve margin balance",
			"details": err.Error(),
		})
	}

	logger.Info("Margin balance retrieved")
	return c.JSON(balance)
}

// GetFuturesBalance retrieves balance from Binance Futures Account via REST API
func (h *APIHandler) GetFuturesBalance(c fiber.Ctx) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	balance, err := service.FetchFuturesBalance(ctx)
	if err != nil {
		logger.Error("failed to get futures balance", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error":   "failed to retrieve futures balance",
			"details": err.Error(),
		})
	}

	logger.Info("Futures balance retrieved")
	return c.JSON(balance)
}

// GetAllBalances retrieves balances from all account types via REST API
func (h *APIHandler) GetAllBalances(c fiber.Ctx) error {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	balances, err := service.FetchAllBalances(ctx)
	if err != nil {
		logger.Error("failed to get all balances", "error", err)
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{
			"error":   "failed to retrieve balances",
			"details": err.Error(),
		})
	}

	logger.Info("All balances retrieved")
	return c.JSON(balances)
}

// MarketStreamWS handles WebSocket connections for market data and order updates
func (h *APIHandler) MarketStreamWS(c fiber.Ctx) error {
	// Get the WebSocket connection
	ws := c.Accepts("websocket")
	if ws != "websocket" {
		return c.Status(fiber.StatusUpgradeRequired).JSON(fiber.Map{
			"error": "WebSocket upgrade required",
		})
	}

	clientID := uuid.New().String()
	logger.Info("WebSocket client connected", "client_id", clientID)

	// Send connection confirmation
	confirmation := fiber.Map{
		"type":      "connection",
		"client_id": clientID,
		"timestamp": time.Now().Unix(),
		"message":   "Connected to market stream (orders and market data)",
	}

	logger.Info("Market stream client ready", "client_id", clientID)

	return c.JSON(confirmation)
}

// OrderStreamWS handles WebSocket connections for real-time order updates
func (h *APIHandler) OrderStreamWS(c fiber.Ctx) error {
	// Get the WebSocket connection
	ws := c.Accepts("websocket")
	if ws != "websocket" {
		return c.Status(fiber.StatusUpgradeRequired).JSON(fiber.Map{
			"error": "WebSocket upgrade required",
		})
	}

	clientID := uuid.New().String()
	logger.Info("Order WebSocket client connected", "client_id", clientID)

	// Send connection confirmation
	confirmation := fiber.Map{
		"type":      "connection",
		"client_id": clientID,
		"timestamp": time.Now().Unix(),
		"message":   "Connected to order stream",
	}

	logger.Info("Order stream client ready", "client_id", clientID)

	return c.JSON(confirmation)
}
