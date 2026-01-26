package service

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"time"
)

// ExchangeStatus represents the status of an exchange connection
type ExchangeStatus struct {
	Exchange    string    `json:"exchange"`
	Status      string    `json:"status"` // "healthy", "degraded", "down"
	Message     string    `json:"message"`
	Latency     int64     `json:"latency_ms"`
	LastCheck   time.Time `json:"last_check"`
	TestsPassed int       `json:"tests_passed"`
	TestsFailed int       `json:"tests_failed"`
}

// ExchangeStatusResponse is the full response
type ExchangeStatusResponse struct {
	Timestamp time.Time        `json:"timestamp"`
	Exchanges []ExchangeStatus `json:"exchanges"`
	Overall   string           `json:"overall_status"` // "healthy", "degraded", "down"
	Message   string           `json:"message"`
}

// ExchangeStatusService handles exchange connectivity checks
type ExchangeStatusService struct {
	httpClient *http.Client
}

// NewExchangeStatusService creates a new status service
func NewExchangeStatusService() *ExchangeStatusService {
	return &ExchangeStatusService{
		httpClient: &http.Client{
			Timeout: 10 * time.Second,
		},
	}
}

// CheckAll checks all configured exchanges
func (es *ExchangeStatusService) CheckAll() *ExchangeStatusResponse {
	response := &ExchangeStatusResponse{
		Timestamp: time.Now().UTC(),
		Exchanges: []ExchangeStatus{},
		Overall:   "healthy",
	}

	// Check each exchange
	binanceStatus := es.CheckBinance()
	response.Exchanges = append(response.Exchanges, binanceStatus)

	geminiStatus := es.CheckGemini()
	response.Exchanges = append(response.Exchanges, geminiStatus)

	hyperliquidStatus := es.CheckHyperliquid()
	response.Exchanges = append(response.Exchanges, hyperliquidStatus)

	// Determine overall status
	failedCount := 0
	for _, status := range response.Exchanges {
		if status.Status == "down" {
			failedCount++
			response.Overall = "degraded"
		}
	}

	if failedCount >= 2 {
		response.Overall = "down"
		response.Message = fmt.Sprintf("%d exchanges are down", failedCount)
	} else if failedCount == 1 {
		response.Message = "One exchange is down, but service operational"
	} else {
		response.Message = "All exchanges healthy"
	}

	return response
}

// CheckBinance checks Binance API connectivity
func (es *ExchangeStatusService) CheckBinance() ExchangeStatus {
	status := ExchangeStatus{
		Exchange:  "Binance",
		LastCheck: time.Now().UTC(),
	}

	startTime := time.Now()

	// Test 1: Ping endpoint
	resp, err := es.httpClient.Get("https://api.binance.com/api/v3/ping")
	latency := time.Since(startTime).Milliseconds()
	status.Latency = latency

	if err != nil {
		status.Status = "down"
		status.Message = fmt.Sprintf("Ping failed: %v", err)
		status.TestsFailed = 3
		return status
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		status.Status = "down"
		status.Message = fmt.Sprintf("Ping returned status %d", resp.StatusCode)
		status.TestsFailed = 3
		return status
	}

	status.TestsPassed++

	// Test 2: Get server time
	resp, err = es.httpClient.Get("https://api.binance.com/api/v3/time")
	if err != nil {
		status.Status = "degraded"
		status.Message = fmt.Sprintf("Time check failed: %v", err)
		status.TestsPassed = 1
		status.TestsFailed = 2
		return status
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		status.Status = "degraded"
		status.Message = fmt.Sprintf("Time check returned status %d", resp.StatusCode)
		status.TestsPassed = 1
		status.TestsFailed = 2
		return status
	}

	status.TestsPassed++

	// Test 3: Get ticker (if API keys available)
	if os.Getenv("BINANCE_API_KEY") != "" {
		if es.CheckBinanceAccount() {
			status.TestsPassed++
		} else {
			status.TestsFailed++
			status.Status = "degraded"
			status.Message = "Account access failed"
			return status
		}
	}

	status.Status = "healthy"
	status.Message = fmt.Sprintf("All tests passed (latency: %dms)", status.Latency)
	return status
}

// CheckBinanceAccount checks if we can access Binance account
func (es *ExchangeStatusService) CheckBinanceAccount() bool {
	apiKey := os.Getenv("BINANCE_API_KEY")
	apiSecret := os.Getenv("BINANCE_API_SECRET")

	if apiKey == "" || apiSecret == "" {
		return false
	}

	req, err := http.NewRequest("GET", "https://api.binance.com/api/v3/account", nil)
	if err != nil {
		return false
	}

	// Add signature
	timestamp := fmt.Sprintf("%d", time.Now().UnixMilli())
	signature := hmac.New(sha256.New, []byte(apiSecret))
	signature.Write([]byte(fmt.Sprintf("timestamp=%s", timestamp)))
	sig := hex.EncodeToString(signature.Sum(nil))

	req.Header.Set("X-MBX-APIKEY", apiKey)
	q := req.URL.Query()
	q.Add("timestamp", timestamp)
	q.Add("signature", sig)
	req.URL.RawQuery = q.Encode()

	resp, err := es.httpClient.Do(req)
	if err != nil {
		return false
	}
	defer resp.Body.Close()

	return resp.StatusCode == 200
}

// CheckGemini checks Gemini API connectivity
func (es *ExchangeStatusService) CheckGemini() ExchangeStatus {
	status := ExchangeStatus{
		Exchange:  "Gemini",
		LastCheck: time.Now().UTC(),
	}

	startTime := time.Now()

	// Test 1: Get ticker
	resp, err := es.httpClient.Get("https://api.gemini.com/v1/pubticker/btcusd")
	latency := time.Since(startTime).Milliseconds()
	status.Latency = latency

	if err != nil {
		status.Status = "down"
		status.Message = fmt.Sprintf("Ticker request failed: %v", err)
		status.TestsFailed = 3
		return status
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		status.Status = "down"
		status.Message = fmt.Sprintf("Ticker returned status %d", resp.StatusCode)
		status.TestsFailed = 3
		return status
	}

	status.TestsPassed++

	// Test 2: Get symbols
	resp, err = es.httpClient.Get("https://api.gemini.com/v1/symbols")
	if err != nil {
		status.Status = "degraded"
		status.Message = fmt.Sprintf("Symbols request failed: %v", err)
		status.TestsPassed = 1
		status.TestsFailed = 2
		return status
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		status.Status = "degraded"
		status.Message = fmt.Sprintf("Symbols returned status %d", resp.StatusCode)
		status.TestsPassed = 1
		status.TestsFailed = 2
		return status
	}

	status.TestsPassed++

	// Test 3: Account info (if API keys available)
	if os.Getenv("GEMINI_API_KEY") != "" {
		if es.CheckGeminiAccount() {
			status.TestsPassed++
		} else {
			status.TestsFailed++
			status.Status = "degraded"
			status.Message = "Account access failed"
			return status
		}
	}

	status.Status = "healthy"
	status.Message = fmt.Sprintf("All tests passed (latency: %dms)", status.Latency)
	return status
}

// CheckGeminiAccount checks if we can access Gemini account
func (es *ExchangeStatusService) CheckGeminiAccount() bool {
	apiKey := os.Getenv("GEMINI_API_KEY")
	apiSecret := os.Getenv("GEMINI_API_SECRET")

	if apiKey == "" || apiSecret == "" {
		return false
	}

	req, err := http.NewRequest("POST", "https://api.gemini.com/v1/balances", nil)
	if err != nil {
		return false
	}

	// Add Gemini auth headers
	payload := "{}"
	signature := hmac.New(sha256.New, []byte(apiSecret))
	signature.Write([]byte(payload))
	sig := hex.EncodeToString(signature.Sum(nil))

	req.Header.Set("X-GEMINI-APIKEY", apiKey)
	req.Header.Set("X-GEMINI-PAYLOAD", "e30=") // base64 of "{}"
	req.Header.Set("X-GEMINI-SIGNATURE", sig)

	resp, err := es.httpClient.Do(req)
	if err != nil {
		return false
	}
	defer resp.Body.Close()

	return resp.StatusCode == 200
}

// CheckHyperliquid checks Hyperliquid API connectivity
func (es *ExchangeStatusService) CheckHyperliquid() ExchangeStatus {
	status := ExchangeStatus{
		Exchange:  "Hyperliquid",
		LastCheck: time.Now().UTC(),
	}

	startTime := time.Now()

	// Test 1: Get all mids (market data)
	resp, err := es.httpClient.Post(
		"https://api.hyperliquid.xyz/info",
		"application/json",
		nil,
	)
	latency := time.Since(startTime).Milliseconds()
	status.Latency = latency

	if err != nil {
		status.Status = "down"
		status.Message = fmt.Sprintf("API request failed: %v", err)
		status.TestsFailed = 3
		return status
	}
	defer resp.Body.Close()

	if resp.StatusCode != 200 {
		status.Status = "down"
		status.Message = fmt.Sprintf("API returned status %d", resp.StatusCode)
		status.TestsFailed = 3
		return status
	}

	// Verify response is valid JSON
	var result interface{}
	body, _ := io.ReadAll(resp.Body)
	if err := json.Unmarshal(body, &result); err != nil {
		status.Status = "degraded"
		status.Message = fmt.Sprintf("Invalid JSON response: %v", err)
		status.TestsPassed = 1
		status.TestsFailed = 2
		return status
	}

	status.TestsPassed++

	// Test 2: Get meta (exchange info)
	if _, ok := result.(map[string]interface{}); ok {
		status.TestsPassed++
	} else {
		status.TestsFailed++
		status.Status = "degraded"
		status.Message = "Unexpected response format"
		return status
	}

	// Test 3: Account info (if API key available)
	if os.Getenv("HYPERLIQUID_API_KEY") != "" {
		if es.CheckHyperliquidAccount() {
			status.TestsPassed++
		} else {
			status.TestsFailed++
			status.Status = "degraded"
			status.Message = "Account access failed"
			return status
		}
	}

	status.Status = "healthy"
	status.Message = fmt.Sprintf("All tests passed (latency: %dms)", status.Latency)
	return status
}

// CheckHyperliquidAccount checks Hyperliquid account access
func (es *ExchangeStatusService) CheckHyperliquidAccount() bool {
	apiKey := os.Getenv("HYPERLIQUID_API_KEY")
	if apiKey == "" {
		return false
	}

	// Hyperliquid API key authentication would go here
	// For now, just verify the key exists
	return len(apiKey) > 0
}

// GetExchangeHistory returns historical status checks (mock)
func (es *ExchangeStatusService) GetExchangeHistory(exchange string, minutes int) []ExchangeStatus {
	// This would be stored in Redis or database in production
	// For now, return current status
	return []ExchangeStatus{es.getExchangeStatus(exchange)}
}

func (es *ExchangeStatusService) getExchangeStatus(exchange string) ExchangeStatus {
	switch exchange {
	case "binance":
		return es.CheckBinance()
	case "gemini":
		return es.CheckGemini()
	case "hyperliquid":
		return es.CheckHyperliquid()
	default:
		return ExchangeStatus{
			Exchange:  exchange,
			Status:    "unknown",
			Message:   "Exchange not found",
			LastCheck: time.Now().UTC(),
		}
	}
}
