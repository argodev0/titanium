package main

import (
	"context"
	"fmt"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/joho/godotenv"
	"github.com/titanium-trading/backend/internal/auth"
	"github.com/titanium-trading/backend/internal/config"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/internal/handler"
	"github.com/titanium-trading/backend/internal/middleware"
	"github.com/titanium-trading/backend/internal/repository"
	"github.com/titanium-trading/backend/internal/service"
	"github.com/titanium-trading/backend/internal/websocket"
	"github.com/titanium-trading/backend/pkg/cache"
	l "github.com/titanium-trading/backend/pkg/logger"
)

func main() {
	// Initialize logger
	if err := l.Initialize("info"); err != nil {
		fmt.Fprintf(os.Stderr, "failed to initialize logger: %v\n", err)
		os.Exit(1)
	}
	defer l.Sync()

	// Load environment variables (.env in backend or repo root) so API keys are available
	_ = godotenv.Load()
	_ = godotenv.Load("../.env")

	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		l.Fatal("failed to load configuration", "error", err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Connect to database
	dbService, err := service.NewDatabaseService(&cfg.Database)
	if err != nil {
		l.Fatal("failed to setup database", "error", err)
	}
	defer dbService.Close()

	// Run migrations
	if err := dbService.Migrate(); err != nil {
		l.Fatal("failed to run migrations", "error", err)
	}

	// Initialize cache
	redisCache := cache.NewRedisCache(
		cfg.Redis.Host,
		cfg.Redis.Port,
		cfg.Redis.Password,
		cfg.Redis.DB,
	)
	defer redisCache.Close()

	// Initialize event bus and strategy engine
	eventBus := engine.NewEventBus(cfg.Engine.MaxWorkers, cfg.Engine.EventBufferSize)
	eventBus.Start(ctx)
	defer eventBus.Stop()

	strategyEngine := engine.NewStrategyEngine(
		eventBus,
		cfg.Engine.MaxWorkers,
		cfg.Engine.StrategyBuffer,
	)
	strategyEngine.Start(ctx)
	defer strategyEngine.Stop()

	// Initialize market data streams
	marketStream := websocket.NewMarketDataStream(
		cfg.Market.WebSocketURL,
		cfg.Market.Symbols,
		eventBus,
		cfg.Market.ReconnectDelay,
	)

	// Start market data streaming in background
	go func() {
		if err := marketStream.Connect(ctx); err != nil {
			l.Error("failed to connect to market stream", "error", err)
		}
		if err := marketStream.Listen(ctx); err != nil {
			l.Error("market stream error", "error", err)
		}
	}()
	defer marketStream.Stop()

	// Initialize Fiber app
	app := fiber.New(fiber.Config{
		AppName: "Titanium Trading Engine v1.0.7",
	})

	// Middleware
	app.Use(cors.New())
	app.Use(logger.New())

	// Initialize repositories
	repoFactory := repository.NewRepositoryFactory(dbService.DB)

	// Initialize API handler
	apiHandler := handler.NewAPIHandler(
		dbService.DB,
		redisCache,
		strategyEngine,
		eventBus,
		repoFactory,
	)

	// Routes
	setupRoutes(app, apiHandler)

	// Start server in background
	go func() {
		addr := fmt.Sprintf("%s:%d", cfg.Server.Host, cfg.Server.Port)
		l.Info("starting server", "address", addr)
		if err := app.Listen(addr); err != nil {
			l.Error("server error", "error", err)
		}
	}()

	// Graceful shutdown
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)

	sig := <-sigChan
	l.Info("received signal", "signal", sig)

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer shutdownCancel()

	if err := app.ShutdownWithContext(shutdownCtx); err != nil {
		l.Error("server shutdown error", "error", err)
	}

	l.Info("server shutdown complete")
}

// setupRoutes configures all API routes
func setupRoutes(app *fiber.App, h *handler.APIHandler) {
	// Initialize JWT service for authentication
	jwtService := auth.NewJWTService()

	api := app.Group("/api")
	v1 := api.Group("/v1")

	// Public endpoints (no auth required)
	v1.Post("/auth/login", h.Login)
	v1.Post("/auth/refresh", h.RefreshToken)
	v1.Get("/health", h.HealthCheck)
	v1.Get("/status/exchanges", h.GetExchangeStatus)

	// Protected API - apply auth middleware to all other routes
	v1.Use(middleware.AuthMiddleware(jwtService))

	v1.Get("/debug", h.DebugStatus)

	// Strategy endpoints
	strategies := v1.Group("/strategies")
	strategies.Post("/", h.CreateStrategy)
	strategies.Get("/:id", h.GetStrategy)
	strategies.Post("/:id/backtest", h.RunBacktest)

	// Bot endpoints
	bots := v1.Group("/bots")
	bots.Post("/", h.CreateBot)
	bots.Get("/", h.GetBots)
	bots.Post("/:id/start", h.StartBot)
	bots.Post("/:id/stop", h.StopBot)

	// Portfolio endpoints
	portfolio := v1.Group("/portfolio")
	portfolio.Get("/", h.GetPortfolio)
	portfolio.Get("/live", h.GetLivePortfolio)

	// Balance endpoints
	binance := v1.Group("/binance")
	binance.Get("/balance/spot", h.GetSpotBalance)
	binance.Get("/balance/margin", h.GetMarginBalance)
	binance.Get("/balance/futures", h.GetFuturesBalance)
	binance.Get("/balance/all", h.GetAllBalances)

	// WebSocket endpoints (market streaming and order updates)
	v1.Get("/market/stream", h.MarketStreamWS)
	v1.Get("/orders/stream", h.OrderStreamWS)

	// Market endpoints
	market := v1.Group("/market")
	market.Get("/tickers", h.GetMarketTickers)

	// Debug/Status endpoints
	status := v1.Group("/status")
	status.Get("/exchanges", h.GetExchangeStatus)

	l.Info("routes configured")
}
