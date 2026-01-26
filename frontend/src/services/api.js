/**
 * TITANIUM TRADING PLATFORM - API SERVICE CLIENT
 * Centralized API communication layer for all backend endpoints
 */

const API_BASE = '/api/v1';

// Helper: Make authenticated fetch requests
const fetchWithAuth = async (endpoint, options = {}) => {
  const token = localStorage.getItem('auth_token');
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
};

// ==================== AUTHENTICATION ====================

export const authService = {
  login: (email, password) =>
    fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(r => r.json()),

  refreshToken: (token) =>
    fetchWithAuth('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  logout: () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_id');
  },
};

// ==================== PORTFOLIO & BALANCES ====================

export const portfolioService = {
  // Get live portfolio data from exchanges
  getLivePortfolio: () => fetchWithAuth('/portfolio/live'),

  // Get stored portfolio from database
  getPortfolio: (userId) =>
    fetchWithAuth(`/portfolio?user_id=${userId}`),

  // Get all balances across all exchange account types
  getAllBalances: () => fetchWithAuth('/binance/balance/all'),

  // Get spot balance
  getSpotBalance: () => fetchWithAuth('/binance/balance/spot'),

  // Get margin balance
  getMarginBalance: () => fetchWithAuth('/binance/balance/margin'),

  // Get futures balance
  getFuturesBalance: () => fetchWithAuth('/binance/balance/futures'),
};

// ==================== MARKET DATA ====================

export const marketService = {
  // Get market tickers
  getTickers: (symbols = []) => {
    const query = symbols.length ? `?symbols=${symbols.join(',')}` : '';
    return fetchWithAuth(`/market/tickers${query}`);
  },

  // Get candle/OHLC data
  getCandles: (symbol, timeframe = '1H', limit = 200) =>
    fetchWithAuth(`/market/candles?symbol=${symbol}&timeframe=${timeframe}&limit=${limit}`),

  // Get exchange status
  getExchangeStatus: () => fetchWithAuth('/exchange/status'),

  // WebSocket connection for real-time data
  connectMarketStream: (onData, onError) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}${API_BASE}/market/stream`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('[MarketStream] Connected');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onData(data);
      } catch (error) {
        console.error('[MarketStream] Parse error:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('[MarketStream] Error:', error);
      if (onError) onError(error);
    };

    ws.onclose = () => {
      console.log('[MarketStream] Disconnected, will reconnect...');
      setTimeout(() => marketService.connectMarketStream(onData, onError), 3000);
    };

    return ws;
  },
};

// ==================== STRATEGIES ====================

export const strategyService = {
  // Create new strategy
  createStrategy: (userId, data) =>
    fetchWithAuth('/strategies', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        ...data,
      }),
    }),

  // Get single strategy
  getStrategy: (strategyId) =>
    fetchWithAuth(`/strategies/${strategyId}`),

  // Get all strategies for user
  getUserStrategies: (userId) =>
    fetchWithAuth(`/strategies?user_id=${userId}`),

  // Update strategy
  updateStrategy: (strategyId, data) =>
    fetchWithAuth(`/strategies/${strategyId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Delete strategy
  deleteStrategy: (strategyId) =>
    fetchWithAuth(`/strategies/${strategyId}`, {
      method: 'DELETE',
    }),

  // Run backtest
  runBacktest: (data) =>
    fetchWithAuth('/backtest', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ==================== BOTS ====================

export const botService = {
  // Create new bot
  createBot: (userId, data) =>
    fetchWithAuth('/bots', {
      method: 'POST',
      body: JSON.stringify({
        user_id: userId,
        ...data,
      }),
    }),

  // Get single bot
  getBot: (botId) =>
    fetchWithAuth(`/bots/${botId}`),

  // Get all bots for user
  getUserBots: (userId) =>
    fetchWithAuth(`/bots?user_id=${userId}`),

  // Start bot
  startBot: (botId) =>
    fetchWithAuth(`/bots/${botId}/start`, {
      method: 'POST',
    }),

  // Stop bot
  stopBot: (botId) =>
    fetchWithAuth(`/bots/${botId}/stop`, {
      method: 'POST',
    }),

  // Pause bot
  pauseBot: (botId) =>
    fetchWithAuth(`/bots/${botId}/pause`, {
      method: 'POST',
    }),

  // Resume bot
  resumeBot: (botId) =>
    fetchWithAuth(`/bots/${botId}/resume`, {
      method: 'POST',
    }),

  // Get bot performance metrics
  getBotMetrics: (botId) =>
    fetchWithAuth(`/bots/${botId}/metrics`),

  // Get bot trades
  getBotTrades: (botId, limit = 50) =>
    fetchWithAuth(`/bots/${botId}/trades?limit=${limit}`),
};

// ==================== ORDERS ====================

export const orderService = {
  // Get all orders for user
  getOrders: (userId, limit = 50) =>
    fetchWithAuth(`/orders?user_id=${userId}&limit=${limit}`),

  // Get open orders
  getOpenOrders: () =>
    fetchWithAuth('/orders/open'),

  // Create order
  createOrder: (data) =>
    fetchWithAuth('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Cancel order
  cancelOrder: (orderId) =>
    fetchWithAuth(`/orders/${orderId}`, {
      method: 'DELETE',
    }),

  // Get order details
  getOrder: (orderId) =>
    fetchWithAuth(`/orders/${orderId}`),
};

// ==================== POSITIONS ====================

export const positionService = {
  // Get all open positions
  getPositions: () =>
    fetchWithAuth('/positions'),

  // Get position details
  getPosition: (positionId) =>
    fetchWithAuth(`/positions/${positionId}`),

  // Close position
  closePosition: (positionId) =>
    fetchWithAuth(`/positions/${positionId}/close`, {
      method: 'POST',
    }),

  // Update position (stop loss, take profit)
  updatePosition: (positionId, data) =>
    fetchWithAuth(`/positions/${positionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};

// ==================== SYSTEM ====================

export const systemService = {
  // Health check
  healthCheck: () => fetchWithAuth('/health'),

  // Debug status
  debugStatus: () => fetchWithAuth('/debug/status'),

  // Get system metrics
  getMetrics: () => fetchWithAuth('/metrics'),
};

export default {
  auth: authService,
  portfolio: portfolioService,
  market: marketService,
  strategy: strategyService,
  bot: botService,
  order: orderService,
  position: positionService,
  system: systemService,
};
