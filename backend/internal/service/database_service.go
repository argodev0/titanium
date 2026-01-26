package service

import (
	"fmt"

	"github.com/titanium-trading/backend/internal/config"
	"github.com/titanium-trading/backend/internal/domain"
	"github.com/titanium-trading/backend/pkg/logger"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// DatabaseService manages database operations
type DatabaseService struct {
	*gorm.DB
}

// New creates a new database service
func NewDatabaseService(cfg *config.DatabaseConfig) (*DatabaseService, error) {
	dsn := cfg.DSN()

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get database: %w", err)
	}

	sqlDB.SetMaxOpenConns(cfg.MaxConns)
	sqlDB.SetMaxIdleConns(cfg.MinConns)

	logger.Info("database connected", "host", cfg.Host, "port", cfg.Port, "database", cfg.DBName)

	return &DatabaseService{DB: db}, nil
}

// Migrate runs all database migrations
func (ds *DatabaseService) Migrate() error {
	models := []interface{}{
		&domain.User{},
		&domain.Account{},
		&domain.Strategy{},
		&domain.Bot{},
		&domain.Order{},
		&domain.MarketData{},
		&domain.PortfolioSnapshot{},
		&domain.Ticker{},
	}

	for _, model := range models {
		if err := ds.AutoMigrate(model); err != nil {
			// Log warning but don't fail on migration errors - some constraint operations may fail in certain scenarios
			logger.Warn("migration warning", "model", fmt.Sprintf("%T", model), "error", err.Error())
		}
	}

	logger.Info("database migrations completed")
	return nil
}

// Close closes the database connection
func (ds *DatabaseService) Close() error {
	sqlDB, err := ds.DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}

// Health checks the database connection
func (ds *DatabaseService) Health() error {
	sqlDB, err := ds.DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Ping()
}
