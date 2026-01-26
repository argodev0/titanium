package service

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"
)

// AssetBalance represents a live asset balance with USD valuation.
type AssetBalance struct {
	Asset    string  `json:"asset"`
	Free     float64 `json:"free"`
	Locked   float64 `json:"locked"`
	Total    float64 `json:"total"`
	ValueUSD float64 `json:"value_usd"`
}

// ExchangeBalance aggregates balances per exchange.
type ExchangeBalance struct {
	Exchange   string         `json:"exchange"`
	Account    string         `json:"account_type,omitempty"`
	TotalUSD   float64        `json:"total_usd"`
	Balances   []AssetBalance `json:"balances"`
	LastSynced time.Time      `json:"last_synced"`
}

// LivePortfolio combines all configured exchanges.
type LivePortfolio struct {
	AggregatedUSD float64           `json:"aggregated_usd"`
	Exchanges     []ExchangeBalance `json:"exchanges"`
	Timestamp     time.Time         `json:"timestamp"`
	Warnings      []string          `json:"warnings,omitempty"`
}

var httpClient = &http.Client{Timeout: 10 * time.Second}

// FetchLivePortfolio retrieves balances from configured exchanges.
func FetchLivePortfolio(ctx context.Context) (*LivePortfolio, error) {
	exchanges := make([]ExchangeBalance, 0)
	warnings := make([]string, 0)
	totalUSD := 0.0

	// Fetch Binance Spot
	if ex, warn, err := fetchBinancePortfolio(ctx); err == nil && ex != nil {
		exchanges = append(exchanges, *ex)
		totalUSD += ex.TotalUSD
		if warn != "" {
			warnings = append(warnings, warn)
		}
	} else if err != nil {
		warnings = append(warnings, fmt.Sprintf("binance-spot: %v", err))
	}

	// Fetch Binance Futures
	if ex, warn, err := fetchBinanceFuturesPortfolio(ctx); err == nil && ex != nil {
		exchanges = append(exchanges, *ex)
		totalUSD += ex.TotalUSD
		if warn != "" {
			warnings = append(warnings, warn)
		}
	} else if err != nil {
		warnings = append(warnings, fmt.Sprintf("binance-futures: %v", err))
	}

	// Fetch Binance Margin
	if ex, warn, err := fetchBinanceMarginPortfolio(ctx); err == nil && ex != nil {
		exchanges = append(exchanges, *ex)
		totalUSD += ex.TotalUSD
		if warn != "" {
			warnings = append(warnings, warn)
		}
	} else if err != nil {
		warnings = append(warnings, fmt.Sprintf("binance-margin: %v", err))
	}

	if ex, warn, err := fetchGeminiPortfolio(ctx); err == nil && ex != nil {
		exchanges = append(exchanges, *ex)
		totalUSD += ex.TotalUSD
		if warn != "" {
			warnings = append(warnings, warn)
		}
	} else if err != nil {
		warnings = append(warnings, fmt.Sprintf("gemini: %v", err))
	}

	if len(exchanges) == 0 {
		return nil, errors.New("no exchanges configured or reachable")
	}

	return &LivePortfolio{
		AggregatedUSD: totalUSD,
		Exchanges:     exchanges,
		Timestamp:     time.Now(),
		Warnings:      warnings,
	}, nil
}

// fetchBinancePortfolio fetches balances from Binance Spot REST.
func fetchBinancePortfolio(ctx context.Context) (*ExchangeBalance, string, error) {
	apiKey := strings.TrimSpace(os.Getenv("BINANCE_API_KEY"))
	apiSecret := strings.TrimSpace(os.Getenv("BINANCE_API_SECRET"))
	if apiKey == "" || apiSecret == "" {
		return nil, "", errors.New("binance api credentials missing")
	}

	baseURL := strings.TrimSuffix(os.Getenv("TITANIUM_MARKET_REST_URL"), "/")
	if baseURL == "" {
		baseURL = "https://api.binance.com"
	}

	timestamp := time.Now().UnixMilli()
	query := fmt.Sprintf("timestamp=%d&recvWindow=5000", timestamp)
	mac := hmac.New(sha256.New, []byte(apiSecret))
	mac.Write([]byte(query))
	signature := hex.EncodeToString(mac.Sum(nil))

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fmt.Sprintf("%s/api/v3/account?%s&signature=%s", baseURL, query, signature), nil)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("X-MBX-APIKEY", apiKey)

	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("binance account api returned status %d", resp.StatusCode)
	}

	var account struct {
		Balances []struct {
			Asset  string `json:"asset"`
			Free   string `json:"free"`
			Locked string `json:"locked"`
		} `json:"balances"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&account); err != nil {
		return nil, "", err
	}

	balances := make([]AssetBalance, 0, len(account.Balances))
	totalUSD := 0.0
	priceCache := make(map[string]float64)
	warning := ""

	for _, b := range account.Balances {
		free, _ := strconv.ParseFloat(b.Free, 64)
		locked, _ := strconv.ParseFloat(b.Locked, 64)
		total := free + locked
		if total == 0 {
			continue
		}

		price, err := resolveUSDPrice(ctx, baseURL, strings.ToUpper(b.Asset), priceCache)
		if err != nil {
			if warning == "" {
				warning = "some assets could not be priced; totals may be understated"
			}
			price = 0
		}

		value := total * price
		totalUSD += value

		balances = append(balances, AssetBalance{
			Asset:    strings.ToUpper(b.Asset),
			Free:     free,
			Locked:   locked,
			Total:    total,
			ValueUSD: value,
		})
	}

	return &ExchangeBalance{
		Exchange:   "Binance",
		Account:    "Spot",
		TotalUSD:   totalUSD,
		Balances:   balances,
		LastSynced: time.Now(),
	}, warning, nil
}

// fetchGeminiPortfolio fetches balances from Gemini REST.
func fetchGeminiPortfolio(ctx context.Context) (*ExchangeBalance, string, error) {
	apiKey := strings.TrimSpace(os.Getenv("GEMINI_API_KEY"))
	apiSecret := strings.TrimSpace(os.Getenv("GEMINI_API_SECRET"))
	if apiKey == "" || apiSecret == "" {
		return nil, "", errors.New("gemini api credentials missing")
	}

	payload := fmt.Sprintf(`{"request":"/v1/balances","nonce":"%d"}`, time.Now().UnixNano())
	encoded := base64.StdEncoding.EncodeToString([]byte(payload))

	mac := hmac.New(sha512.New384, []byte(apiSecret))
	mac.Write([]byte(encoded))
	signature := hex.EncodeToString(mac.Sum(nil))

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://api.gemini.com/v1/balances", nil)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("Content-Type", "text/plain")
	req.Header.Set("X-GEMINI-APIKEY", apiKey)
	req.Header.Set("X-GEMINI-PAYLOAD", encoded)
	req.Header.Set("X-GEMINI-SIGNATURE", signature)

	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("gemini balances api returned status %d", resp.StatusCode)
	}

	var balancesResp []struct {
		Currency               string `json:"currency"`
		Amount                 string `json:"amount"`
		Available              string `json:"available"`
		AvailableForWithdrawal string `json:"availableForWithdrawal"`
		Type                   string `json:"type"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&balancesResp); err != nil {
		return nil, "", err
	}

	balances := make([]AssetBalance, 0, len(balancesResp))
	totalUSD := 0.0
	priceCache := make(map[string]float64)
	warning := ""

	for _, b := range balancesResp {
		amount, _ := strconv.ParseFloat(b.Amount, 64)
		available, _ := strconv.ParseFloat(b.Available, 64)
		if amount == 0 {
			continue
		}

		price, err := resolveUSDPrice(ctx, "https://api.binance.com", strings.ToUpper(b.Currency), priceCache)
		if err != nil {
			if warning == "" {
				warning = "some gemini assets could not be priced; totals may be understated"
			}
			price = 0
		}

		value := amount * price
		totalUSD += value

		balances = append(balances, AssetBalance{
			Asset:    strings.ToUpper(b.Currency),
			Free:     available,
			Locked:   amount - available,
			Total:    amount,
			ValueUSD: value,
		})
	}

	return &ExchangeBalance{
		Exchange:   "Gemini",
		Account:    "Spot",
		TotalUSD:   totalUSD,
		Balances:   balances,
		LastSynced: time.Now(),
	}, warning, nil
}

// resolveUSDPrice fetches a USD price for a given asset using Binance public ticker.
func resolveUSDPrice(ctx context.Context, baseURL, asset string, cache map[string]float64) (float64, error) {
	if asset == "USD" || asset == "USDT" || asset == "BUSD" || asset == "USDC" {
		return 1.0, nil
	}

	if price, ok := cache[asset]; ok {
		return price, nil
	}

	symbol := asset + "USDT"
	priceURL := fmt.Sprintf("%s/api/v3/ticker/price?symbol=%s", strings.TrimSuffix(baseURL, "/"), symbol)

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, priceURL, nil)
	if err != nil {
		return 0, err
	}

	resp, err := httpClient.Do(req)
	if err != nil {
		return 0, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return 0, fmt.Errorf("price lookup failed with status %d", resp.StatusCode)
	}

	var res struct {
		Price string `json:"price"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&res); err != nil {
		return 0, err
	}

	price, err := strconv.ParseFloat(res.Price, 64)
	if err != nil {
		return 0, err
	}

	cache[asset] = price
	return price, nil
}

// fetchBinanceFuturesPortfolio fetches balances from Binance Futures REST.
func fetchBinanceFuturesPortfolio(ctx context.Context) (*ExchangeBalance, string, error) {
	apiKey := strings.TrimSpace(os.Getenv("BINANCE_API_KEY"))
	apiSecret := strings.TrimSpace(os.Getenv("BINANCE_API_SECRET"))
	if apiKey == "" || apiSecret == "" {
		return nil, "", errors.New("binance api credentials missing")
	}

	baseURL := "https://fapi.binance.com"

	timestamp := time.Now().UnixMilli()
	query := fmt.Sprintf("timestamp=%d&recvWindow=5000", timestamp)
	mac := hmac.New(sha256.New, []byte(apiSecret))
	mac.Write([]byte(query))
	signature := hex.EncodeToString(mac.Sum(nil))

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fmt.Sprintf("%s/fapi/v3/account?%s&signature=%s", baseURL, query, signature), nil)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("X-MBX-APIKEY", apiKey)

	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("binance futures account api returned status %d", resp.StatusCode)
	}

	var futuresAccount struct {
		Assets []struct {
			Asset            string `json:"asset"`
			WalletBalance    string `json:"walletBalance"`
			UnrealisedProfit string `json:"unrealisedProfit"`
			MarginBalance    string `json:"marginBalance"`
		} `json:"assets"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&futuresAccount); err != nil {
		return nil, "", err
	}

	balances := make([]AssetBalance, 0, len(futuresAccount.Assets))
	totalUSD := 0.0
	priceCache := make(map[string]float64)
	warning := ""

	for _, a := range futuresAccount.Assets {
		walletBal, _ := strconv.ParseFloat(a.WalletBalance, 64)
		unrealizedProfit, _ := strconv.ParseFloat(a.UnrealisedProfit, 64)
		total := walletBal + unrealizedProfit
		if total == 0 {
			continue
		}

		price, err := resolveUSDPrice(ctx, "https://api.binance.com", strings.ToUpper(a.Asset), priceCache)
		if err != nil {
			if warning == "" {
				warning = "some futures assets could not be priced; totals may be understated"
			}
			price = 0
		}

		value := total * price
		totalUSD += value

		balances = append(balances, AssetBalance{
			Asset:    strings.ToUpper(a.Asset),
			Free:     walletBal,
			Locked:   unrealizedProfit,
			Total:    total,
			ValueUSD: value,
		})
	}

	return &ExchangeBalance{
		Exchange:   "Binance",
		Account:    "Futures",
		TotalUSD:   totalUSD,
		Balances:   balances,
		LastSynced: time.Now(),
	}, warning, nil
}

// fetchBinanceMarginPortfolio fetches balances from Binance Margin REST.
func fetchBinanceMarginPortfolio(ctx context.Context) (*ExchangeBalance, string, error) {
	apiKey := strings.TrimSpace(os.Getenv("BINANCE_API_KEY"))
	apiSecret := strings.TrimSpace(os.Getenv("BINANCE_API_SECRET"))
	if apiKey == "" || apiSecret == "" {
		return nil, "", errors.New("binance api credentials missing")
	}

	baseURL := strings.TrimSuffix(os.Getenv("TITANIUM_MARKET_REST_URL"), "/")
	if baseURL == "" {
		baseURL = "https://api.binance.com"
	}

	timestamp := time.Now().UnixMilli()
	query := fmt.Sprintf("timestamp=%d&recvWindow=5000", timestamp)
	mac := hmac.New(sha256.New, []byte(apiSecret))
	mac.Write([]byte(query))
	signature := hex.EncodeToString(mac.Sum(nil))

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, fmt.Sprintf("%s/sapi/v1/margin/account?%s&signature=%s", baseURL, query, signature), nil)
	if err != nil {
		return nil, "", err
	}
	req.Header.Set("X-MBX-APIKEY", apiKey)

	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, "", err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, "", fmt.Errorf("binance margin account api returned status %d", resp.StatusCode)
	}

	var marginAccount struct {
		UserAssets []struct {
			Asset    string `json:"asset"`
			Free     string `json:"free"`
			Locked   string `json:"locked"`
			Borrowed string `json:"borrowed"`
			Interest string `json:"interest"`
		} `json:"userAssets"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&marginAccount); err != nil {
		return nil, "", err
	}

	balances := make([]AssetBalance, 0, len(marginAccount.UserAssets))
	totalUSD := 0.0
	priceCache := make(map[string]float64)
	warning := ""

	for _, ua := range marginAccount.UserAssets {
		free, _ := strconv.ParseFloat(ua.Free, 64)
		locked, _ := strconv.ParseFloat(ua.Locked, 64)
		total := free + locked
		if total == 0 {
			continue
		}

		price, err := resolveUSDPrice(ctx, baseURL, strings.ToUpper(ua.Asset), priceCache)
		if err != nil {
			if warning == "" {
				warning = "some margin assets could not be priced; totals may be understated"
			}
			price = 0
		}

		value := total * price
		totalUSD += value

		balances = append(balances, AssetBalance{
			Asset:    strings.ToUpper(ua.Asset),
			Free:     free,
			Locked:   locked,
			Total:    total,
			ValueUSD: value,
		})
	}

	return &ExchangeBalance{
		Exchange:   "Binance",
		Account:    "Margin",
		TotalUSD:   totalUSD,
		Balances:   balances,
		LastSynced: time.Now(),
	}, warning, nil
}
