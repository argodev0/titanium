package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/datatypes"
)

// JSONMap represents a JSON object stored in the database
type JSONMap map[string]interface{}

// User represents a trading account user
type User struct {
	ID           uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	Email        string     `gorm:"uniqueIndex;not null" json:"email"`
	PasswordHash string     `gorm:"not null" json:"-"`
	APIKey       string     `gorm:"uniqueIndex;not null" json:"-"`
	IsActive     bool       `gorm:"default:true" json:"is_active"`
	CreatedAt    time.Time  `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt    time.Time  `gorm:"autoUpdateTime" json:"updated_at"`
	Accounts     []Account  `gorm:"foreignKey:UserID" json:"accounts,omitempty"`
	Strategies   []Strategy `gorm:"foreignKey:UserID" json:"strategies,omitempty"`
	Bots         []Bot      `gorm:"foreignKey:UserID" json:"bots,omitempty"`
}

// Account represents a connected exchange account
type Account struct {
	ID           uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	UserID       uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	Exchange     string     `gorm:"not null;index" json:"exchange"`
	APIKey       string     `gorm:"not null" json:"-"`
	APISecret    string     `gorm:"not null" json:"-"`
	TotalBalance float64    `gorm:"default:0" json:"total_balance"`
	AvailBalance float64    `gorm:"default:0" json:"available_balance"`
	IsActive     bool       `gorm:"default:true" json:"is_active"`
	LastSyncAt   *time.Time `json:"last_sync_at,omitempty"`
	CreatedAt    time.Time  `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt    time.Time  `gorm:"autoUpdateTime" json:"updated_at"`
	User         *User      `gorm:"foreignKey:UserID" json:"-"`
}

// Strategy represents a trading strategy definition
type Strategy struct {
	ID             uuid.UUID                   `gorm:"type:uuid;primaryKey" json:"id"`
	UserID         uuid.UUID                   `gorm:"type:uuid;not null;index" json:"user_id"`
	Name           string                      `gorm:"not null" json:"name"`
	Description    string                      `json:"description"`
	LogicPrompt    string                      `gorm:"type:text" json:"logic_prompt"`
	Symbol         string                      `gorm:"not null" json:"symbol"`
	Timeframe      string                      `json:"timeframe"`
	Parameters     datatypes.JSONType[JSONMap] `gorm:"type:jsonb" json:"parameters"`
	BacktestResult datatypes.JSONType[JSONMap] `gorm:"type:jsonb" json:"backtest_result,omitempty"`
	Status         string                      `gorm:"default:'draft'" json:"status"`
	CreatedAt      time.Time                   `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt      time.Time                   `gorm:"autoUpdateTime" json:"updated_at"`
	User           *User                       `gorm:"foreignKey:UserID" json:"-"`
	Bots           []Bot                       `gorm:"foreignKey:StrategyID" json:"bots,omitempty"`
}

// Bot represents a deployed trading bot instance
type Bot struct {
	ID            uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	UserID        uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	StrategyID    uuid.UUID  `gorm:"type:uuid;not null;index" json:"strategy_id"`
	AccountID     uuid.UUID  `gorm:"type:uuid;not null;index" json:"account_id"`
	Name          string     `gorm:"not null" json:"name"`
	Symbol        string     `gorm:"not null" json:"symbol"`
	OrderSize     float64    `json:"order_size"`
	Leverage      float64    `json:"leverage"`
	MaxAllocation float64    `json:"max_allocation"`
	ExecutionMode string     `gorm:"default:'dry_run'" json:"execution_mode"`
	Status        string     `gorm:"default:'stopped'" json:"status"`
	TotalTrades   int64      `gorm:"default:0" json:"total_trades"`
	TotalPnL      float64    `gorm:"default:0" json:"total_pnl"`
	ROI           float64    `gorm:"default:0" json:"roi"`
	Drawdown      float64    `gorm:"default:0" json:"drawdown"`
	SharpeRatio   float64    `gorm:"default:0" json:"sharpe_ratio"`
	LastTradeAt   *time.Time `json:"last_trade_at,omitempty"`
	CreatedAt     time.Time  `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt     time.Time  `gorm:"autoUpdateTime" json:"updated_at"`
	User          *User      `gorm:"foreignKey:UserID" json:"-"`
	Strategy      *Strategy  `gorm:"foreignKey:StrategyID" json:"-"`
	Account       *Account   `gorm:"foreignKey:AccountID" json:"-"`
	Orders        []Order    `gorm:"foreignKey:BotID" json:"orders,omitempty"`
}

// Order represents a single trade order
type Order struct {
	ID              uuid.UUID  `gorm:"type:uuid;primaryKey" json:"id"`
	BotID           uuid.UUID  `gorm:"type:uuid;not null;index" json:"bot_id"`
	Exchange        string     `gorm:"not null" json:"exchange"`
	ExchangeOrderID string     `gorm:"index" json:"exchange_order_id"`
	Symbol          string     `gorm:"not null" json:"symbol"`
	Side            string     `gorm:"not null" json:"side"`
	OrderType       string     `gorm:"not null" json:"order_type"`
	Quantity        float64    `gorm:"not null" json:"quantity"`
	Price           float64    `gorm:"not null" json:"price"`
	FilledQty       float64    `gorm:"default:0" json:"filled_qty"`
	FilledPrice     float64    `gorm:"default:0" json:"filled_price"`
	Commission      float64    `gorm:"default:0" json:"commission"`
	Status          string     `gorm:"not null" json:"status"`
	PnL             float64    `gorm:"default:0" json:"pnl"`
	ExecutedAt      *time.Time `json:"executed_at,omitempty"`
	CreatedAt       time.Time  `gorm:"autoCreateTime" json:"created_at"`
	UpdatedAt       time.Time  `gorm:"autoUpdateTime" json:"updated_at"`
	Bot             *Bot       `gorm:"foreignKey:BotID" json:"-"`
}

// MarketData represents real-time market candle data
type MarketData struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	Symbol    string    `gorm:"not null;index" json:"symbol"`
	Timeframe string    `gorm:"not null" json:"timeframe"`
	Open      float64   `json:"open"`
	High      float64   `json:"high"`
	Low       float64   `json:"low"`
	Close     float64   `json:"close"`
	Volume    float64   `json:"volume"`
	Timestamp time.Time `gorm:"index" json:"timestamp"`
	CreatedAt time.Time `gorm:"autoCreateTime" json:"created_at"`
}

// PortfolioSnapshot represents a user's portfolio at a point in time
type PortfolioSnapshot struct {
	ID               uuid.UUID                   `gorm:"type:uuid;primaryKey" json:"id"`
	UserID           uuid.UUID                   `gorm:"type:uuid;not null;index" json:"user_id"`
	TotalBalance     float64                     `json:"total_balance"`
	AvailableBalance float64                     `json:"available_balance"`
	TotalPnL         float64                     `json:"total_pnl"`
	ROI              float64                     `json:"roi"`
	Allocation       datatypes.JSONType[JSONMap] `gorm:"type:jsonb" json:"allocation"`
	CreatedAt        time.Time                   `gorm:"autoCreateTime" json:"created_at"`
	User             *User                       `gorm:"foreignKey:UserID" json:"-"`
}

// Ticker represents ticker price data
type Ticker struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey" json:"id"`
	Symbol    string    `gorm:"not null;index" json:"symbol"`
	Price     float64   `json:"price"`
	Change24h float64   `json:"change_24h"`
	High24h   float64   `json:"high_24h"`
	Low24h    float64   `json:"low_24h"`
	Volume24h float64   `json:"volume_24h"`
	Exchange  string    `json:"exchange"`
	UpdatedAt time.Time `gorm:"autoUpdateTime" json:"updated_at"`
}
