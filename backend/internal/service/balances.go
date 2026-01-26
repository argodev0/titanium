package service

import (
	"context"
	"fmt"
)

// BalanceResponse represents balance data for different account types
type BalanceResponse struct {
	AccountType string                 `json:"account_type"`
	Status      string                 `json:"status"`
	Timestamp   string                 `json:"timestamp"`
	Data        map[string]interface{} `json:"data"`
}

// FetchSpotBalance fetches balance from Binance Spot Account via REST API
func FetchSpotBalance(ctx context.Context) (*BalanceResponse, error) {
	portfolio, err := FetchLivePortfolio(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch spot balance: %w", err)
	}

	// Extract spot balance from portfolio
	var spotData map[string]interface{}
	for _, ex := range portfolio.Exchanges {
		if ex.Account == "SPOT" || ex.Exchange == "binance" {
			spotData = map[string]interface{}{
				"balances":    ex.Balances,
				"total_usd":   ex.TotalUSD,
				"last_synced": ex.LastSynced,
			}
			break
		}
	}

	return &BalanceResponse{
		AccountType: "SPOT",
		Status:      "active",
		Timestamp:   portfolio.Timestamp.Format("2006-01-02T15:04:05Z07:00"),
		Data:        spotData,
	}, nil
}

// FetchMarginBalance fetches balance from Binance Margin Account via REST API
func FetchMarginBalance(ctx context.Context) (*BalanceResponse, error) {
	portfolio, err := FetchLivePortfolio(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch margin balance: %w", err)
	}

	// Extract margin balance from portfolio
	var marginData map[string]interface{}
	for _, ex := range portfolio.Exchanges {
		if ex.Account == "MARGIN" {
			marginData = map[string]interface{}{
				"balances":    ex.Balances,
				"total_usd":   ex.TotalUSD,
				"last_synced": ex.LastSynced,
			}
			break
		}
	}

	return &BalanceResponse{
		AccountType: "MARGIN",
		Status:      "active",
		Timestamp:   portfolio.Timestamp.Format("2006-01-02T15:04:05Z07:00"),
		Data:        marginData,
	}, nil
}

// FetchFuturesBalance fetches balance from Binance USDT-M Futures Account via REST API
func FetchFuturesBalance(ctx context.Context) (*BalanceResponse, error) {
	portfolio, err := FetchLivePortfolio(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch futures balance: %w", err)
	}

	// Extract futures balance from portfolio
	var futuresData map[string]interface{}
	for _, ex := range portfolio.Exchanges {
		if ex.Account == "FUTURES" {
			futuresData = map[string]interface{}{
				"balances":    ex.Balances,
				"total_usd":   ex.TotalUSD,
				"last_synced": ex.LastSynced,
			}
			break
		}
	}

	return &BalanceResponse{
		AccountType: "FUTURES",
		Status:      "active",
		Timestamp:   portfolio.Timestamp.Format("2006-01-02T15:04:05Z07:00"),
		Data:        futuresData,
	}, nil
}

// FetchAllBalances fetches balances from all account types via REST API
func FetchAllBalances(ctx context.Context) (map[string]interface{}, error) {
	portfolio, err := FetchLivePortfolio(ctx)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch all balances: %w", err)
	}

	accounts := make(map[string]interface{})

	// Organize by exchange and account type
	for _, ex := range portfolio.Exchanges {
		if ex.Exchange == "binance" {
			accountType := ex.Account
			if accountType == "" {
				accountType = "spot"
			}

			accounts[accountType] = &BalanceResponse{
				AccountType: accountType,
				Status:      "active",
				Timestamp:   ex.LastSynced.Format("2006-01-02T15:04:05Z07:00"),
				Data: map[string]interface{}{
					"balances":  ex.Balances,
					"total_usd": ex.TotalUSD,
				},
			}
		}
	}

	result := map[string]interface{}{
		"timestamp": portfolio.Timestamp.Format("2006-01-02T15:04:05Z07:00"),
		"accounts":  accounts,
		"warnings":  portfolio.Warnings,
	}

	return result, nil
}
