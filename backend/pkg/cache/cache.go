package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type Cache interface {
	Get(ctx context.Context, key string, v interface{}) error
	Set(ctx context.Context, key string, v interface{}, ttl time.Duration) error
	Delete(ctx context.Context, key string) error
	Clear(ctx context.Context) error
	SetNX(ctx context.Context, key string, v interface{}, ttl time.Duration) (bool, error)
}

type RedisCache struct {
	client *redis.Client
}

// NewRedisCache creates a new Redis cache instance
func NewRedisCache(host string, port int, password string, db int) *RedisCache {
	client := redis.NewClient(&redis.Options{
		Addr:     fmt.Sprintf("%s:%d", host, port),
		Password: password,
		DB:       db,
	})
	return &RedisCache{client: client}
}

// Get retrieves a value from cache
func (rc *RedisCache) Get(ctx context.Context, key string, v interface{}) error {
	val, err := rc.client.Get(ctx, key).Result()
	if err != nil {
		if err == redis.Nil {
			return fmt.Errorf("key not found: %s", key)
		}
		return fmt.Errorf("failed to get key: %w", err)
	}

	if err := json.Unmarshal([]byte(val), v); err != nil {
		return fmt.Errorf("failed to unmarshal value: %w", err)
	}

	return nil
}

// Set stores a value in cache
func (rc *RedisCache) Set(ctx context.Context, key string, v interface{}, ttl time.Duration) error {
	data, err := json.Marshal(v)
	if err != nil {
		return fmt.Errorf("failed to marshal value: %w", err)
	}

	if err := rc.client.Set(ctx, key, data, ttl).Err(); err != nil {
		return fmt.Errorf("failed to set key: %w", err)
	}

	return nil
}

// Delete removes a key from cache
func (rc *RedisCache) Delete(ctx context.Context, key string) error {
	if err := rc.client.Del(ctx, key).Err(); err != nil {
		return fmt.Errorf("failed to delete key: %w", err)
	}
	return nil
}

// Clear clears all keys from the current database
func (rc *RedisCache) Clear(ctx context.Context) error {
	if err := rc.client.FlushDB(ctx).Err(); err != nil {
		return fmt.Errorf("failed to clear database: %w", err)
	}
	return nil
}

// SetNX sets a value only if the key doesn't exist
func (rc *RedisCache) SetNX(ctx context.Context, key string, v interface{}, ttl time.Duration) (bool, error) {
	data, err := json.Marshal(v)
	if err != nil {
		return false, fmt.Errorf("failed to marshal value: %w", err)
	}

	ok, err := rc.client.SetNX(ctx, key, data, ttl).Result()
	if err != nil {
		return false, fmt.Errorf("failed to set key: %w", err)
	}

	return ok, nil
}

// Close closes the Redis connection
func (rc *RedisCache) Close() error {
	return rc.client.Close()
}

// CacheKeys defines common cache key patterns
const (
	OrderBookKey  = "orderbook:%s"
	TickerKey     = "ticker:%s"
	StrategyKey   = "strategy:%s"
	BotStateKey   = "bot:state:%s"
	PortfolioKey  = "portfolio:%s"
	MarketDataKey = "market:%s:%s"
)

// KeyOrderBook returns a cache key for order book data
func KeyOrderBook(symbol string) string {
	return fmt.Sprintf(OrderBookKey, symbol)
}

// KeyTicker returns a cache key for ticker data
func KeyTicker(symbol string) string {
	return fmt.Sprintf(TickerKey, symbol)
}

// KeyStrategy returns a cache key for strategy data
func KeyStrategy(strategyID string) string {
	return fmt.Sprintf(StrategyKey, strategyID)
}

// KeyBotState returns a cache key for bot state
func KeyBotState(botID string) string {
	return fmt.Sprintf(BotStateKey, botID)
}

// KeyPortfolio returns a cache key for portfolio data
func KeyPortfolio(userID string) string {
	return fmt.Sprintf(PortfolioKey, userID)
}

// KeyMarketData returns a cache key for market data
func KeyMarketData(symbol, timeframe string) string {
	return fmt.Sprintf(MarketDataKey, symbol, timeframe)
}
