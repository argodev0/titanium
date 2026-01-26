package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/pkg/logger"
	"nhooyr.io/websocket"
)

// MarketDataStream handles real-time market data streaming
type MarketDataStream struct {
	url            string
	symbols        []string
	eventBus       *engine.EventBus
	conn           *websocket.Conn
	done           chan struct{}
	mu             sync.Mutex
	reconnectDelay time.Duration
	isConnected    bool
}

// NewMarketDataStream creates a new market data stream
func NewMarketDataStream(
	url string,
	symbols []string,
	eventBus *engine.EventBus,
	reconnectDelay time.Duration,
) *MarketDataStream {
	return &MarketDataStream{
		url:            url,
		symbols:        symbols,
		eventBus:       eventBus,
		done:           make(chan struct{}),
		reconnectDelay: reconnectDelay,
	}
}

// Connect establishes the WebSocket connection
func (mds *MarketDataStream) Connect(ctx context.Context) error {
	mds.mu.Lock()
	defer mds.mu.Unlock()

	// Build combined streams URL for Binance Futures
	// Official format: wss://fstream.binance.com/stream?streams=btcusdt@ticker/ethusdt@ticker
	// Reference: https://developers.binance.com/docs/derivatives/usds-margined-futures/websocket-market-streams
	streams := make([]string, len(mds.symbols))
	for i, symbol := range mds.symbols {
		streams[i] = strings.ToLower(symbol) + "@ticker"
	}

	// Handle both wss://fstream.binance.com and wss://fstream.binance.com/ws formats
	baseURL := strings.TrimSuffix(mds.url, "/ws")
	baseURL = strings.TrimSuffix(baseURL, "/")
	combinedURL := baseURL + "/stream?streams=" + strings.Join(streams, "/")

	logger.Debug("[WS_DEBUG] attempting connection",
		"original_url", mds.url,
		"combined_url", combinedURL,
		"symbols", mds.symbols,
	)

	conn, resp, err := websocket.Dial(ctx, combinedURL, nil)
	if err != nil {
		logger.Error("[WS_DEBUG] connection failed",
			"error", err,
			"url", combinedURL,
		)
		return fmt.Errorf("failed to connect to WebSocket: %w", err)
	}

	logger.Debug("[WS_DEBUG] connection established",
		"status_code", resp.StatusCode,
		"url", combinedURL,
	)

	mds.conn = conn
	mds.isConnected = true
	logger.Info("connected to market data stream",
		"url", combinedURL,
		"symbols_count", len(mds.symbols),
	)

	return nil
}

// subscribeToSymbol sends a subscription message for a symbol (kept for dynamic subscriptions)
func (mds *MarketDataStream) subscribeToSymbol(ctx context.Context, symbol string) error {
	stream := strings.ToLower(symbol) + "@ticker"
	subscription := map[string]interface{}{
		"method": "SUBSCRIBE",
		"params": []string{stream},
		"id":     time.Now().UnixNano(),
	}

	data, err := json.Marshal(subscription)
	if err != nil {
		logger.Error("[WS_DEBUG] failed to marshal subscription",
			"symbol", symbol,
			"error", err,
		)
		return fmt.Errorf("failed to marshal subscription: %w", err)
	}

	logger.Debug("[WS_DEBUG] sending subscription",
		"symbol", symbol,
		"stream", stream,
		"payload", string(data),
	)

	if err := mds.conn.Write(ctx, websocket.MessageText, data); err != nil {
		logger.Error("[WS_DEBUG] failed to send subscription",
			"symbol", symbol,
			"error", err,
		)
		return fmt.Errorf("failed to send subscription: %w", err)
	}

	logger.Debug("[WS_DEBUG] subscribed to symbol", "symbol", symbol, "stream", stream)
	return nil
}

// Listen starts listening for market data updates
func (mds *MarketDataStream) Listen(ctx context.Context) error {
	messageCount := 0
	errorCount := 0
	lastLogTime := time.Now()

	defer func() {
		logger.Info("[WS_DEBUG] stream listener shutting down",
			"total_messages", messageCount,
			"total_errors", errorCount,
		)
		mds.mu.Lock()
		if mds.conn != nil {
			mds.conn.Close(websocket.StatusNormalClosure, "")
		}
		mds.isConnected = false
		mds.mu.Unlock()
	}()

	for {
		select {
		case <-ctx.Done():
			logger.Info("[WS_DEBUG] market data stream context done", "reason", ctx.Err())
			return ctx.Err()
		case <-mds.done:
			logger.Info("[WS_DEBUG] market data stream stopped via done channel")
			return nil
		default:
		}

		mds.mu.Lock()
		if mds.conn == nil {
			mds.mu.Unlock()
			logger.Debug("[WS_DEBUG] connection is nil, attempting reconnect")
			if err := mds.Connect(ctx); err != nil {
				errorCount++
				logger.Error("[WS_DEBUG] failed to reconnect",
					"error", err,
					"error_count", errorCount,
					"retry_delay", mds.reconnectDelay,
				)
				select {
				case <-time.After(mds.reconnectDelay):
					continue
				case <-ctx.Done():
					return ctx.Err()
				}
			}
			continue
		}
		mds.mu.Unlock()

		// Read message
		msgType, data, err := mds.conn.Read(ctx)
		if err != nil {
			errorCount++
			logger.Error("[WS_DEBUG] failed to read from WebSocket",
				"error", err,
				"error_count", errorCount,
				"messages_before_error", messageCount,
			)
			mds.mu.Lock()
			if mds.conn != nil {
				mds.conn.Close(websocket.StatusInternalError, "")
			}
			mds.conn = nil
			mds.isConnected = false
			mds.mu.Unlock()

			select {
			case <-time.After(mds.reconnectDelay):
				continue
			case <-ctx.Done():
				return ctx.Err()
			}
		}

		if msgType == websocket.MessageText {
			messageCount++
			// Log stats every 30 seconds
			if time.Since(lastLogTime) > 30*time.Second {
				logger.Info("[WS_DEBUG] stream stats",
					"messages_received", messageCount,
					"errors", errorCount,
					"connected", mds.isConnected,
				)
				lastLogTime = time.Now()
			}
			if err := mds.processMessage(ctx, data); err != nil {
				logger.Error("[WS_DEBUG] failed to process market data",
					"error", err,
					"data_len", len(data),
				)
			}
		}
	}
}

// CombinedStreamMessage represents a message from Binance combined streams
type CombinedStreamMessage struct {
	Stream string          `json:"stream"`
	Data   json.RawMessage `json:"data"`
}

// processMessage processes an incoming market data message
func (mds *MarketDataStream) processMessage(ctx context.Context, data []byte) error {
	// First, try to parse as combined stream format
	var combined CombinedStreamMessage
	if err := json.Unmarshal(data, &combined); err == nil && combined.Stream != "" {
		// Combined stream format - extract the actual data
		logger.Debug("[WS_DEBUG] processing combined stream message",
			"stream", combined.Stream,
			"data_len", len(combined.Data),
		)
		data = combined.Data
	}

	var ticker TickerData
	if err := json.Unmarshal(data, &ticker); err != nil {
		logger.Debug("[WS_DEBUG] failed to unmarshal ticker",
			"data", string(data),
			"error", err,
		)
		return fmt.Errorf("failed to unmarshal ticker data: %w", err)
	}

	// Skip non-ticker messages (like subscription confirmations)
	if ticker.EventType == "" || ticker.Symbol == "" {
		logger.Debug("[WS_DEBUG] skipping non-ticker message",
			"event_type", ticker.EventType,
			"symbol", ticker.Symbol,
		)
		return nil
	}

	logger.Debug("[WS_DEBUG] received ticker",
		"symbol", ticker.Symbol,
		"price", ticker.LastPrice,
		"volume", ticker.TotalTradedVolume,
	)

	tick := &engine.MarketDataTick{
		ID:        uuid.New().String(),
		Symbol:    ticker.Symbol,
		Timestamp: ticker.EventTime,
		Price:     ticker.LastPrice,
		Volume:    ticker.TotalTradedVolume,
		Bid:       ticker.BestBid,
		Ask:       ticker.BestAsk,
	}

	event := &engine.Event{
		Type:      engine.EventMarketData,
		Timestamp: time.Now().Unix(),
		Data: map[string]interface{}{
			"tick": tick,
		},
		Source:  "market_data_stream",
		TraceID: tick.ID,
	}

	if err := mds.eventBus.Publish(ctx, event); err != nil {
		logger.Error("[WS_DEBUG] failed to publish market data event", "error", err)
	}

	return nil
}

// Stop stops the market data stream
func (mds *MarketDataStream) Stop() {
	mds.mu.Lock()
	defer mds.mu.Unlock()

	if mds.conn != nil {
		mds.conn.Close(websocket.StatusNormalClosure, "")
		mds.conn = nil
	}

	close(mds.done)
	mds.isConnected = false
	logger.Info("market data stream stopped")
}

// IsConnected returns whether the stream is connected
func (mds *MarketDataStream) IsConnected() bool {
	mds.mu.Lock()
	defer mds.mu.Unlock()
	return mds.isConnected
}

// TickerData represents ticker data from the exchange
type TickerData struct {
	Symbol              string  `json:"s"`
	PriceChange         float64 `json:"p,string"`
	PriceChangePercent  float64 `json:"P,string"`
	WeightedAvgPrice    float64 `json:"w,string"`
	PrevClosePrice      float64 `json:"x,string"`
	LastPrice           float64 `json:"c,string"`
	LastQty             float64 `json:"Q,string"`
	BestBid             float64 `json:"b,string"`
	BestBidQty          float64 `json:"B,string"`
	BestAsk             float64 `json:"a,string"`
	BestAskQty          float64 `json:"A,string"`
	OpenPrice           float64 `json:"o,string"`
	HighPrice           float64 `json:"h,string"`
	LowPrice            float64 `json:"l,string"`
	TotalTradedQty      float64 `json:"v,string"`
	TotalTradedVolume   float64 `json:"q,string"`
	StatisticsOpenTime  int64   `json:"O"`
	StatisticsCloseTime int64   `json:"C"`
	FirstTradeID        int64   `json:"F"`
	LastTradeID         int64   `json:"L"`
	TotalTrades         int64   `json:"n"`
	EventTime           int64   `json:"E"`
	EventType           string  `json:"e"`
}

// OrderBookStream handles order book updates
type OrderBookStream struct {
	url            string
	symbol         string
	eventBus       *engine.EventBus
	conn           *websocket.Conn
	done           chan struct{}
	mu             sync.Mutex
	reconnectDelay time.Duration
	isConnected    bool
	depth          int
}

// NewOrderBookStream creates a new order book stream
func NewOrderBookStream(
	url string,
	symbol string,
	depth int,
	eventBus *engine.EventBus,
	reconnectDelay time.Duration,
) *OrderBookStream {
	return &OrderBookStream{
		url:            url,
		symbol:         symbol,
		depth:          depth,
		eventBus:       eventBus,
		done:           make(chan struct{}),
		reconnectDelay: reconnectDelay,
	}
}

// Connect establishes the WebSocket connection
func (obs *OrderBookStream) Connect(ctx context.Context) error {
	obs.mu.Lock()
	defer obs.mu.Unlock()

	conn, _, err := websocket.Dial(ctx, obs.url, nil)
	if err != nil {
		return fmt.Errorf("failed to connect to order book stream: %w", err)
	}

	obs.conn = conn
	obs.isConnected = true
	logger.Info("connected to order book stream", "symbol", obs.symbol)

	return nil
}

// Listen starts listening for order book updates
func (obs *OrderBookStream) Listen(ctx context.Context) error {
	defer func() {
		obs.mu.Lock()
		if obs.conn != nil {
			obs.conn.Close(websocket.StatusNormalClosure, "")
		}
		obs.isConnected = false
		obs.mu.Unlock()
	}()

	for {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-obs.done:
			return nil
		default:
		}

		obs.mu.Lock()
		if obs.conn == nil {
			obs.mu.Unlock()
			if err := obs.Connect(ctx); err != nil {
				logger.Error("failed to reconnect order book stream", "error", err)
				select {
				case <-time.After(obs.reconnectDelay):
					continue
				case <-ctx.Done():
					return ctx.Err()
				}
			}
			continue
		}
		obs.mu.Unlock()

		msgType, data, err := obs.conn.Read(ctx)
		if err != nil {
			logger.Error("failed to read from order book stream", "error", err)
			obs.mu.Lock()
			obs.conn.Close(websocket.StatusInternalError, "")
			obs.conn = nil
			obs.isConnected = false
			obs.mu.Unlock()
			continue
		}

		if msgType == websocket.MessageText {
			if err := obs.processOrderBook(ctx, data); err != nil {
				logger.Error("failed to process order book", "error", err)
			}
		}
	}
}

// processOrderBook processes order book updates
func (obs *OrderBookStream) processOrderBook(ctx context.Context, data []byte) error {
	var orderBook OrderBookData
	if err := json.Unmarshal(data, &orderBook); err != nil {
		return fmt.Errorf("failed to unmarshal order book: %w", err)
	}

	event := &engine.Event{
		Type:      engine.EventMarketData,
		Timestamp: time.Now().Unix(),
		Data: map[string]interface{}{
			"order_book": orderBook,
		},
		Source:  "order_book_stream",
		TraceID: uuid.New().String(),
	}

	return obs.eventBus.Publish(ctx, event)
}

// Stop stops the order book stream
func (obs *OrderBookStream) Stop() {
	obs.mu.Lock()
	defer obs.mu.Unlock()

	if obs.conn != nil {
		obs.conn.Close(websocket.StatusNormalClosure, "")
		obs.conn = nil
	}

	close(obs.done)
	obs.isConnected = false
}

// OrderBookData represents order book data
type OrderBookData struct {
	LastUpdateID int64      `json:"lastUpdateId"`
	Bids         [][]string `json:"bids"`
	Asks         [][]string `json:"asks"`
	EventTime    int64      `json:"E"`
}
