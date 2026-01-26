package service

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"strings"
)

// MarketTicker represents a simplified ticker snapshot.
type MarketTicker struct {
	Symbol    string  `json:"symbol"`
	Price     float64 `json:"price"`
	Change24h float64 `json:"change_24h"`
	Volume24h float64 `json:"volume_24h"`
	Exchange  string  `json:"exchange"`
}

// FetchMarketTickers queries Binance 24h ticker endpoint for the given symbols.
func FetchMarketTickers(ctx context.Context, baseURL string, symbols []string) ([]MarketTicker, error) {
	if len(symbols) == 0 {
		return []MarketTicker{}, nil
	}

	symbolsJSON, err := json.Marshal(wrapSymbols(symbols))
	if err != nil {
		return nil, fmt.Errorf("failed to marshal symbols: %w", err)
	}

	params := url.Values{}
	params.Set("symbols", string(symbolsJSON))

	apiURL := fmt.Sprintf("%s/api/v3/ticker/24hr?%s", strings.TrimSuffix(baseURL, "/"), params.Encode())

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, apiURL, nil)
	if err != nil {
		return nil, err
	}

	resp, err := httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("ticker endpoint returned status %d", resp.StatusCode)
	}

	var raw []struct {
		Symbol             string `json:"symbol"`
		LastPrice          string `json:"lastPrice"`
		PriceChangePercent string `json:"priceChangePercent"`
		QuoteVolume        string `json:"quoteVolume"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&raw); err != nil {
		return nil, err
	}

	tickers := make([]MarketTicker, 0, len(raw))
	for _, t := range raw {
		price, _ := strconv.ParseFloat(t.LastPrice, 64)
		change, _ := strconv.ParseFloat(t.PriceChangePercent, 64)
		volume, _ := strconv.ParseFloat(t.QuoteVolume, 64)

		tickers = append(tickers, MarketTicker{
			Symbol:    t.Symbol,
			Price:     price,
			Change24h: change,
			Volume24h: volume,
			Exchange:  "Binance",
		})
	}

	return tickers, nil
}

func wrapSymbols(symbols []string) []string {
	wrapped := make([]string, len(symbols))
	for i, s := range symbols {
		wrapped[i] = fmt.Sprintf("\"%s\"", strings.ToUpper(strings.TrimSpace(s)))
	}
	return wrapped
}
