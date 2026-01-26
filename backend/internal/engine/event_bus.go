package engine

import (
	"context"
	"fmt"
	"sync"

	"github.com/google/uuid"
	"github.com/titanium-trading/backend/pkg/logger"
)

// Event types for the event bus
type EventType string

const (
	EventMarketData      EventType = "market_data"
	EventOrderCreated    EventType = "order_created"
	EventOrderFilled     EventType = "order_filled"
	EventOrderCanceled   EventType = "order_canceled"
	EventOrderUpdate     EventType = "order_update"
	EventSignalGenerated EventType = "signal_generated"
	EventBotStarted      EventType = "bot_started"
	EventBotStopped      EventType = "bot_stopped"
	EventError           EventType = "error"
)

// Event represents a domain event
type Event struct {
	Type      EventType              `json:"type"`
	Timestamp int64                  `json:"timestamp"`
	Data      map[string]interface{} `json:"data"`
	Source    string                 `json:"source"`
	TraceID   string                 `json:"trace_id"`
}

// EventHandler is a function that processes an event
type EventHandler func(ctx context.Context, event *Event) error

// EventBus manages event publishing and subscription
type EventBus struct {
	mu           sync.RWMutex
	handlers     map[EventType][]EventHandler
	eventChannel chan *Event
	done         chan struct{}
	workers      int
}

// NewEventBus creates a new event bus
func NewEventBus(workers int, bufferSize int) *EventBus {
	return &EventBus{
		handlers:     make(map[EventType][]EventHandler),
		eventChannel: make(chan *Event, bufferSize),
		done:         make(chan struct{}),
		workers:      workers,
	}
}

// Subscribe registers a handler for a specific event type
func (eb *EventBus) Subscribe(eventType EventType, handler EventHandler) {
	eb.mu.Lock()
	defer eb.mu.Unlock()

	if _, exists := eb.handlers[eventType]; !exists {
		eb.handlers[eventType] = make([]EventHandler, 0)
	}

	eb.handlers[eventType] = append(eb.handlers[eventType], handler)
	logger.Info("handler subscribed", "event_type", eventType)
}

// Publish publishes an event to the bus
func (eb *EventBus) Publish(ctx context.Context, event *Event) error {
	select {
	case eb.eventChannel <- event:
		return nil
	case <-ctx.Done():
		return ctx.Err()
	default:
		return fmt.Errorf("event channel full")
	}
}

// Start starts the event bus workers
func (eb *EventBus) Start(ctx context.Context) {
	for i := 0; i < eb.workers; i++ {
		go eb.worker(ctx, i)
	}
	logger.Info("event bus started", "workers", eb.workers)
}

// Stop stops the event bus
func (eb *EventBus) Stop() {
	close(eb.done)
	close(eb.eventChannel)
	logger.Info("event bus stopped")
}

// worker processes events from the channel
func (eb *EventBus) worker(ctx context.Context, id int) {
	for {
		select {
		case event, ok := <-eb.eventChannel:
			if !ok {
				logger.Debug("event bus worker exiting", "worker_id", id)
				return
			}

			if event != nil {
				eb.dispatch(ctx, event)
			}

		case <-eb.done:
			logger.Debug("event bus worker stopping", "worker_id", id)
			return
		case <-ctx.Done():
			logger.Debug("event bus worker context done", "worker_id", id)
			return
		}
	}
}

// dispatch calls all registered handlers for an event
func (eb *EventBus) dispatch(ctx context.Context, event *Event) {
	eb.mu.RLock()
	handlers, exists := eb.handlers[event.Type]
	eb.mu.RUnlock()

	if !exists {
		logger.Debug("no handlers for event type", "event_type", event.Type)
		return
	}

	for _, handler := range handlers {
		if err := handler(ctx, event); err != nil {
			logger.Error("handler error", "event_type", event.Type, "error", err)
		}
	}
}

// WorkPool is a generic worker pool for concurrent task processing
type WorkPool[T any] struct {
	workers  int
	taskChan chan T
	done     chan struct{}
	wg       sync.WaitGroup
}

// NewWorkPool creates a new worker pool
func NewWorkPool[T any](workers int, bufferSize int) *WorkPool[T] {
	return &WorkPool[T]{
		workers:  workers,
		taskChan: make(chan T, bufferSize),
		done:     make(chan struct{}),
	}
}

// Start starts the worker pool
func (wp *WorkPool[T]) Start(ctx context.Context, processor func(context.Context, T) error) {
	for i := 0; i < wp.workers; i++ {
		wp.wg.Add(1)
		go wp.work(ctx, i, processor)
	}
	logger.Info("work pool started", "workers", wp.workers)
}

// Submit submits a task to the pool
func (wp *WorkPool[T]) Submit(task T) error {
	select {
	case wp.taskChan <- task:
		return nil
	default:
		return fmt.Errorf("work pool full")
	}
}

// Stop stops the worker pool and waits for all tasks to complete
func (wp *WorkPool[T]) Stop() {
	close(wp.done)
	wp.wg.Wait()
	close(wp.taskChan)
	logger.Info("work pool stopped")
}

// work is the main worker loop
func (wp *WorkPool[T]) work(ctx context.Context, id int, processor func(context.Context, T) error) {
	defer wp.wg.Done()

	for {
		select {
		case task, ok := <-wp.taskChan:
			if !ok {
				logger.Debug("work pool worker exiting", "worker_id", id)
				return
			}

			if err := processor(ctx, task); err != nil {
				logger.Error("task processing error", "worker_id", id, "error", err)
			}

		case <-wp.done:
			logger.Debug("work pool worker stopping", "worker_id", id)
			return
		case <-ctx.Done():
			logger.Debug("work pool worker context done", "worker_id", id)
			return
		}
	}
}

// MarketDataTick represents a market data tick
type MarketDataTick struct {
	ID        string
	Symbol    string
	Timestamp int64
	Price     float64
	Volume    float64
	Bid       float64
	Ask       float64
}

// OrderSignal represents a trading signal
type OrderSignal struct {
	ID        string
	BotID     uuid.UUID
	Symbol    string
	Side      string
	Quantity  float64
	Price     float64
	Timestamp int64
}

// OrderExecution represents an order execution
type OrderExecution struct {
	OrderID    uuid.UUID
	ExecPrice  float64
	ExecQty    float64
	Commission float64
	Timestamp  int64
	Status     string
}
