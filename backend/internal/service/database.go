package service

import (
	"fmt"

	"github.com/titanium-trading/backend/internal/config"
	"github.com/titanium-trading/backend/internal/domain"
	"github.com/titanium-trading/backend/pkg/logger"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// Database initializes and manages the database connection
type Database struct {
	*gorm.DB
}

// NewDatabase creates a new database connection
func NewDatabase(cfg *config.DatabaseConfig) (*Database, error) {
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

	return &Database{DB: db}, nil
}

// Migrate runs all database migrations
func (db *Database) Migrate() error {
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
		if err := db.AutoMigrate(model); err != nil {
			return fmt.Errorf("failed to migrate %T: %w", model, err)
		}
	}

	logger.Info("database migrations completed")
	return nil
}

// Close closes the database connection
func (db *Database) Close() error {
	sqlDB, err := db.DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Close()
}

// Health checks the database connection
func (db *Database) Health() error {
	sqlDB, err := db.DB.DB()
	if err != nil {
		return err
	}
	return sqlDB.Ping()
}
