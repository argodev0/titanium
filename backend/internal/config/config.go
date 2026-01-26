package config

import (
	"fmt"
	"strings"
	"time"

	"github.com/spf13/viper"
)

type Config struct {
	Server    ServerConfig
	Database  DatabaseConfig
	Redis     RedisConfig
	Market    MarketConfig
	Engine    EngineConfig
	Telemetry TelemetryConfig
}

type ServerConfig struct {
	Host         string
	Port         int
	ReadTimeout  time.Duration
	WriteTimeout time.Duration
	Env          string
}

type DatabaseConfig struct {
	Host     string
	Port     int
	User     string
	Password string
	DBName   string
	SSLMode  string
	MaxConns int
	MinConns int
}

type RedisConfig struct {
	Host     string
	Port     int
	Password string
	DB       int
	PoolSize int
}

type MarketConfig struct {
	WebSocketURL   string
	RestURL        string
	Exchanges      []string
	Symbols        []string
	ReconnectDelay time.Duration
}

type EngineConfig struct {
	MaxWorkers       int
	EventBufferSize  int
	OrderBufferSize  int
	MarketDataBuffer int
	StrategyBuffer   int
	BacktestTimeout  time.Duration
}

type TelemetryConfig struct {
	JaegerEnabled  bool
	JaegerEndpoint string
	LogLevel       string
	PrometheusPort int
}

// Load loads configuration from environment variables and config files
func Load() (*Config, error) {
	viper.SetConfigName("config")
	viper.SetConfigType("yaml")
	viper.AddConfigPath(".")
	viper.AddConfigPath("/etc/titanium")

	// Read config file if it exists
	if err := viper.ReadInConfig(); err != nil {
		if _, ok := err.(viper.ConfigFileNotFoundError); !ok {
			return nil, fmt.Errorf("failed to read config: %w", err)
		}
	}

	// Override with environment variables
	viper.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))
	viper.AutomaticEnv()
	viper.SetEnvPrefix("TITANIUM")

	cfg := &Config{
		Server: ServerConfig{
			Host:         viper.GetString("server.host"),
			Port:         viper.GetInt("server.port"),
			ReadTimeout:  viper.GetDuration("server.read_timeout"),
			WriteTimeout: viper.GetDuration("server.write_timeout"),
			Env:          viper.GetString("env"),
		},
		Database: DatabaseConfig{
			Host:     viper.GetString("database.host"),
			Port:     viper.GetInt("database.port"),
			User:     viper.GetString("database.user"),
			Password: viper.GetString("database.password"),
			DBName:   viper.GetString("database.dbname"),
			SSLMode:  viper.GetString("database.sslmode"),
			MaxConns: viper.GetInt("database.max_conns"),
			MinConns: viper.GetInt("database.min_conns"),
		},
		Redis: RedisConfig{
			Host:     viper.GetString("redis.host"),
			Port:     viper.GetInt("redis.port"),
			Password: viper.GetString("redis.password"),
			DB:       viper.GetInt("redis.db"),
			PoolSize: viper.GetInt("redis.pool_size"),
		},
		Market: MarketConfig{
			WebSocketURL:   viper.GetString("market.websocket_url"),
			RestURL:        viper.GetString("market.rest_url"),
			Exchanges:      splitStringSlice(viper.GetString("market.exchanges")),
			Symbols:        splitStringSlice(viper.GetString("market.symbols")),
			ReconnectDelay: viper.GetDuration("market.reconnect_delay"),
		},
		Engine: EngineConfig{
			MaxWorkers:       viper.GetInt("engine.max_workers"),
			EventBufferSize:  viper.GetInt("engine.event_buffer_size"),
			OrderBufferSize:  viper.GetInt("engine.order_buffer_size"),
			MarketDataBuffer: viper.GetInt("engine.market_data_buffer"),
			StrategyBuffer:   viper.GetInt("engine.strategy_buffer"),
			BacktestTimeout:  viper.GetDuration("engine.backtest_timeout"),
		},
		Telemetry: TelemetryConfig{
			JaegerEnabled:  viper.GetBool("telemetry.jaeger_enabled"),
			JaegerEndpoint: viper.GetString("telemetry.jaeger_endpoint"),
			LogLevel:       viper.GetString("telemetry.log_level"),
			PrometheusPort: viper.GetInt("telemetry.prometheus_port"),
		},
	}

	// Set defaults
	if cfg.Server.Port == 0 {
		cfg.Server.Port = 3000
	}
	if cfg.Server.ReadTimeout == 0 {
		cfg.Server.ReadTimeout = 15 * time.Second
	}
	if cfg.Server.WriteTimeout == 0 {
		cfg.Server.WriteTimeout = 15 * time.Second
	}
	if cfg.Database.Host == "" {
		cfg.Database.Host = "localhost"
	}
	if cfg.Database.Port == 0 {
		cfg.Database.Port = 5432
	}
	if cfg.Database.MaxConns == 0 {
		cfg.Database.MaxConns = 25
	}
	if cfg.Database.MinConns == 0 {
		cfg.Database.MinConns = 5
	}
	if cfg.Redis.Host == "" {
		cfg.Redis.Host = "localhost"
	}
	if cfg.Redis.Port == 0 {
		cfg.Redis.Port = 6379
	}
	if cfg.Engine.MaxWorkers == 0 {
		cfg.Engine.MaxWorkers = 16
	}
	if cfg.Engine.OrderBufferSize == 0 {
		cfg.Engine.OrderBufferSize = 1000
	}
	if cfg.Engine.MarketDataBuffer == 0 {
		cfg.Engine.MarketDataBuffer = 5000
	}
	if cfg.Engine.StrategyBuffer == 0 {
		cfg.Engine.StrategyBuffer = 500
	}
	if cfg.Engine.BacktestTimeout == 0 {
		cfg.Engine.BacktestTimeout = 5 * time.Minute
	}
	if cfg.Telemetry.LogLevel == "" {
		cfg.Telemetry.LogLevel = "info"
	}
	if cfg.Telemetry.PrometheusPort == 0 {
		cfg.Telemetry.PrometheusPort = 9090
	}

	return cfg, nil
}

// splitStringSlice splits a comma-separated string into a slice
// This handles both array values from config files and comma-separated env vars
func splitStringSlice(s string) []string {
	if s == "" {
		return nil
	}
	parts := strings.Split(s, ",")
	result := make([]string, 0, len(parts))
	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed != "" {
			result = append(result, trimmed)
		}
	}
	return result
}

// DSN returns the database connection string
func (c *DatabaseConfig) DSN() string {
	return fmt.Sprintf(
		"host=%s port=%d user=%s password=%s dbname=%s sslmode=%s",
		c.Host, c.Port, c.User, c.Password, c.DBName, c.SSLMode,
	)
}
