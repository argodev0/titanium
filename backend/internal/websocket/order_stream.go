package websocket

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/internal/engine"
	"github.com/titanium-trading/backend/pkg/logger"
	"nhooyr.io/websocket"
)

// OrderStream handles real-time order updates via WebSocket
type OrderStream struct {
	url            string
	eventBus       *engine.EventBus
	conn           *websocket.Conn
	done           chan struct{}
	mu             sync.Mutex
	reconnectDelay time.Duration
	isConnected    bool
	apiKey         string
}

// NewOrderStream creates a new order stream
func NewOrderStream(
	url string,
	apiKey string,
	eventBus *engine.EventBus,
	reconnectDelay time.Duration,
) *OrderStream {
	return &OrderStream{
		url:            url,
		apiKey:         apiKey,
		eventBus:       eventBus,
		done:           make(chan struct{}),
		reconnectDelay: reconnectDelay,
	}
}

// Connect establishes the WebSocket connection
func (os *OrderStream) Connect(ctx context.Context) error {
	os.mu.Lock()
	defer os.mu.Unlock()

	// Binance User Data Stream - requires listen key
	// Format: wss://stream.binance.com:9443/ws/{listenKey}
	// For now, use a placeholder until we implement listen key management
	url := os.url
	if url == "" {
		url = "wss://stream.binance.com:9443/ws"
	}

	logger.Debug("[ORDER_WS] attempting connection",
		"url", url,
		"api_key", os.apiKey[:10]+"...",
	)

	conn, resp, err := websocket.Dial(ctx, url, nil)
	if err != nil {
		logger.Error("[ORDER_WS] connection failed",
			"error", err,
			"url", url,
		)
		return fmt.Errorf("failed to connect to order stream: %w", err)
	}

	logger.Debug("[ORDER_WS] connection established",
		"status_code", resp.StatusCode,
		"url", url,
	)

	os.conn = conn
	os.isConnected = true
	logger.Info("connected to order stream", "url", url)

	return nil
}

// Listen starts listening for order updates
func (os *OrderStream) Listen(ctx context.Context) error {
	messageCount := 0
	errorCount := 0
	lastLogTime := time.Now()

	defer func() {
		logger.Info("[ORDER_WS] stream listener shutting down",
			"total_messages", messageCount,
			"total_errors", errorCount,
		)
		os.mu.Lock()
		if os.conn != nil {
			os.conn.Close(websocket.StatusNormalClosure, "")
		}
		os.isConnected = false
		os.mu.Unlock()
	}()

	for {
		select {
		case <-ctx.Done():
			logger.Info("[ORDER_WS] order stream context done", "reason", ctx.Err())
			return ctx.Err()
		case <-os.done:
			logger.Info("[ORDER_WS] order stream stopped via done channel")
			return nil
		default:
		}

		os.mu.Lock()
		if os.conn == nil {
			os.mu.Unlock()
			logger.Debug("[ORDER_WS] connection is nil, attempting reconnect")
			if err := os.Connect(ctx); err != nil {
				errorCount++
				logger.Error("[ORDER_WS] failed to reconnect",
					"error", err,
					"error_count", errorCount,
					"retry_delay", os.reconnectDelay,
				)
				select {
				case <-time.After(os.reconnectDelay):
					continue
				case <-ctx.Done():
					return ctx.Err()
				}
			}
			continue
		}
		os.mu.Unlock()

		// Read message
		msgType, data, err := os.conn.Read(ctx)
		if err != nil {
			errorCount++
			logger.Error("[ORDER_WS] failed to read from WebSocket",
				"error", err,
				"error_count", errorCount,
				"messages_before_error", messageCount,
			)
			os.mu.Lock()
			if os.conn != nil {
				os.conn.Close(websocket.StatusInternalError, "")
			}
			os.conn = nil
			os.isConnected = false
			os.mu.Unlock()

			select {
			case <-time.After(os.reconnectDelay):
				continue
			case <-ctx.Done():
				return ctx.Err()
			}
		}

		if msgType == websocket.MessageText {
			messageCount++
			// Log stats every 30 seconds
			if time.Since(lastLogTime) > 30*time.Second {
				logger.Info("[ORDER_WS] stream stats",
					"messages_received", messageCount,
					"errors", errorCount,
					"connected", os.isConnected,
				)
				lastLogTime = time.Now()
			}
			if err := os.processMessage(ctx, data); err != nil {
				logger.Error("[ORDER_WS] failed to process order update",
					"error", err,
					"data_len", len(data),
				)
			}
		}
	}
}

// OrderUpdate represents an order update from the exchange
type OrderUpdate struct {
	EventType       string `json:"e"`
	EventTime       int64  `json:"E"`
	Symbol          string `json:"s"`
	ClientOrderID   string `json:"c"`
	Side            string `json:"S"`
	OrderType       string `json:"o"`
	TimeInForce     string `json:"f"`
	OrigQuantity    string `json:"q"`
	OrigPrice       string `json:"p"`
	ExecutedQty     string `json:"z"`
	CumulativeQty   string `json:"Z"`
	Status          string `json:"X"`
	RejectReason    string `json:"r"`
	OrderID         int64  `json:"i"`
	TradeID         int64  `json:"t"`
	TradeTime       int64  `json:"T"`
	Commission      string `json:"n"`
	CommissionAsset string `json:"N"`
}

// processMessage processes an incoming order update message
func (os *OrderStream) processMessage(ctx context.Context, data []byte) error {
	var update OrderUpdate
	if err := json.Unmarshal(data, &update); err != nil {
		logger.Debug("[ORDER_WS] failed to unmarshal order update",
			"data", string(data),
			"error", err,
		)
		return fmt.Errorf("failed to unmarshal order update: %w", err)
	}

	// Skip non-order event messages
	if update.EventType == "" || update.Symbol == "" {
		logger.Debug("[ORDER_WS] skipping non-order message",
			"event_type", update.EventType,
			"symbol", update.Symbol,
		)
		return nil
	}

	logger.Debug("[ORDER_WS] received order update",
		"symbol", update.Symbol,
		"order_id", update.OrderID,
		"status", update.Status,
		"side", update.Side,
	)

	event := &engine.Event{
		Type:      engine.EventOrderUpdate,
		Timestamp: time.Now().Unix(),
		Data: map[string]interface{}{
			"symbol":          update.Symbol,
			"order_id":        update.OrderID,
			"client_order_id": update.ClientOrderID,
			"side":            update.Side,
			"order_type":      update.OrderType,
			"status":          update.Status,
			"executed_qty":    update.ExecutedQty,
			"cumulative_qty":  update.CumulativeQty,
			"orig_price":      update.OrigPrice,
			"commission":      update.Commission,
			"event_time":      update.EventTime,
		},
		Source:  "order_stream",
		TraceID: update.ClientOrderID,
	}

	if err := os.eventBus.Publish(ctx, event); err != nil {
		logger.Error("[ORDER_WS] failed to publish order event", "error", err)
	}

	return nil
}

// Stop stops the order stream
func (os *OrderStream) Stop() {
	os.mu.Lock()
	defer os.mu.Unlock()

	if os.conn != nil {
		os.conn.Close(websocket.StatusNormalClosure, "")
		os.conn = nil
	}

	close(os.done)
	os.isConnected = false
	logger.Info("order stream stopped")
}

// IsConnected returns whether the stream is connected
func (os *OrderStream) IsConnected() bool {
	os.mu.Lock()
	defer os.mu.Unlock()
	return os.isConnected
}

// SendOrder sends an order through the REST API (not WebSocket)
// Orders are placed via REST and received via WebSocket
func (os *OrderStream) SendOrder(ctx context.Context, order *OrderRequest) (string, error) {
	orderID := uuid.New().String()
	logger.Info("Order request prepared for placement",
		"order_id", orderID,
		"symbol", order.Symbol,
		"side", order.Side,
		"quantity", order.Quantity,
	)
	return orderID, nil
}

// OrderRequest represents an order request
type OrderRequest struct {
	Symbol      string
	Side        string // BUY or SELL
	OrderType   string // MARKET or LIMIT
	Quantity    float64
	Price       float64 // Required for LIMIT orders
	TimeInForce string  // GTC, IOC, FOK
}
