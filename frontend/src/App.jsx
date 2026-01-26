import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { 
  TrendingUp, TrendingDown, LayoutDashboard, BrainCircuit, LineChart, 
  Bot, ShieldCheck, History, Settings, Zap, Search, Wallet, 
  Play, Pause, Plus, MoreHorizontal, Cpu, Sparkles, Terminal,
  ExternalLink, ArrowUpRight, ArrowDownRight, ChevronDown, Clock, Coins, Layers,
  Maximize2, Activity, X, Globe, BarChart3
} from 'lucide-react';

/**
 * TITANIUM TRADING PLATFORM
 * Version: 1.0.7
 */

// --- Global Theme ---
const THEME = {
  bg: 'bg-slate-950',
  card: 'bg-slate-900/50 border-slate-800',
  accent: 'blue-500',
  text: 'text-slate-200',
  muted: 'text-slate-400',
  green: 'text-emerald-400',
  red: 'text-rose-400',
};

// --- Constants ---
const COINS = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'NEAR/USDT', 'AVAX/USDT', 'LINK/USDT'];
const TIMEFRAMES = ['1m', '5m', '15m', '1H', '4H', '1D'];
const EXCHANGES = ['Binance Futures', 'Hyperliquid Perps'];
const SAVED_STRATEGIES = [
  'RSI Mean Reversion v2',
  'MACD Scalper Pro',
  'Bollinger Breakout Base',
  'Whale Shadow Tracker'
];

const formatCurrency = (value, maximumFractionDigits = 2) => {
  if (value === undefined || value === null || Number.isNaN(value)) return '$0.00';
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits });
};

const formatNumber = (value, maximumFractionDigits = 2) => {
  if (value === undefined || value === null || Number.isNaN(value)) return '0';
  return Number(value).toLocaleString('en-US', { maximumFractionDigits });
};

const formatSymbol = (symbol) => {
  if (!symbol) return '';
  const cleaned = symbol.replace(/\/+/, '/');
  if (cleaned.includes('/')) return cleaned.replace(/\/+/g, '/');
  if (cleaned.endsWith('USDT')) return cleaned.replace(/USDT$/, '/USDT');
  return cleaned;
};

const generateOhlcData = (count = 300) => {
  let time = Math.floor(Date.now() / 1000) - count * 60;
  let lastClose = 42500;
  return Array.from({ length: count }).map((_, i) => {
    const open = lastClose + (Math.random() * 40 - 20);
    const close = open + (Math.random() * 100 - 50);
    const high = Math.max(open, close) + Math.random() * 30;
    const low = Math.min(open, close) - Math.random() * 30;
    lastClose = close;
    return {
      time: time + i * 60,
      open,
      high,
      low,
      close,
      volume: Math.floor(Math.random() * 1000 + 100),
    };
  });
};

// --- Components ---
const SidebarItem = ({ icon: Icon, label, to, active }) => (
  <Link
    to={to}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active ? 'bg-blue-600/10 text-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.1)]' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium text-sm">{label}</span>
  </Link>
);

const Card = ({ title, children, action }) => (
  <div className={`${THEME.card} rounded-2xl border p-6`}>
    {title && (
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">{title}</h3>
        {action}
      </div>
    )}
    {children}
  </div>
);

/**
 * Dashboard: Main overview page
 */
const Dashboard = ({ livePortfolio, refreshPortfolio, isLoadingPortfolio, portfolioError }) => {
  const [tickers, setTickers] = useState([]);
  const [isLoadingTickers, setIsLoadingTickers] = useState(true);
  const [tickerError, setTickerError] = useState('');

  const fetchTickers = useCallback(async () => {
    setIsLoadingTickers(true);
    try {
      const symbols = COINS.map((c) => c.replace('/', ''));
      const { data } = await axios.get('/api/v1/market/tickers', { params: { symbols: symbols.join(',') } });
      setTickers(data || []);
      setTickerError('');
    } catch (err) {
      setTickerError('Unable to load market tickers');
    } finally {
      setIsLoadingTickers(false);
    }
  }, []);

  useEffect(() => {
    fetchTickers();
    const interval = setInterval(fetchTickers, 8000);
    return () => clearInterval(interval);
  }, [fetchTickers]);

  const totalValue = livePortfolio?.aggregated_usd ?? 0;
  const totalExchanges = livePortfolio?.exchanges?.length ?? 0;
  const totalAssets = livePortfolio?.exchanges?.reduce((sum, ex) => sum + (ex.balances?.length || 0), 0) ?? 0;
  const lastSynced = livePortfolio?.timestamp ? new Date(livePortfolio.timestamp).toLocaleTimeString() : '—';

  const renderBalanceCards = () => {
    if (portfolioError) return <div className="text-rose-400 text-sm">{portfolioError}</div>;
    if (isLoadingPortfolio) return <div className="text-sm text-slate-400">Loading live balances…</div>;
    if (!livePortfolio?.exchanges?.length) return <div className="text-sm text-slate-500">No connected exchanges detected.</div>;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {livePortfolio.exchanges.map((ex, idx) => (
          <div key={`${ex.exchange}-${idx}`} className="p-4 rounded-2xl border border-slate-800 bg-slate-950/50">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">{ex.exchange}</div>
                <div className="text-xl font-black font-mono">{formatCurrency(ex.total_usd)}</div>
                <div className="text-[11px] text-slate-500">{ex.account_type || 'Spot'}</div>
              </div>
              <div className="text-xs text-slate-500 text-right">
                <div>Assets: {ex.balances?.length || 0}</div>
                <div>Synced: {ex.last_synced ? new Date(ex.last_synced).toLocaleTimeString() : '—'}</div>
              </div>
            </div>
            <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
              {(ex.balances || [])
                .slice()
                .sort((a, b) => (b.value_usd || 0) - (a.value_usd || 0))
                .slice(0, 8)
                .map((b, i) => (
                  <div key={`${b.asset}-${i}`} className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500/60" />
                      <span className="font-mono text-slate-200">{b.asset}</span>
                      <span className="text-xs text-slate-500">{formatNumber(b.total, 4)}</span>
                    </div>
                    <div className="font-mono text-emerald-400">{formatCurrency(b.value_usd, 2)}</div>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Portfolio Value', val: formatCurrency(totalValue), icon: Wallet },
          { label: 'Connected Exchanges', val: totalExchanges, sub: 'Live API connections', icon: Globe },
          { label: 'Tracked Assets', val: totalAssets, sub: 'Across all balances', icon: Layers },
          { label: 'Last Sync', val: lastSynced, sub: 'Auto-refresh', icon: Clock },
        ].map((item, idx) => (
          <Card key={idx}>
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">{item.label}</div>
                <div className="text-2xl font-black font-mono tracking-tight">{item.val}</div>
                {item.sub && <div className="text-xs text-slate-500 mt-1">{item.sub}</div>}
              </div>
              <div className="p-3 rounded-xl bg-slate-800/50"><item.icon size={20} className="text-blue-400" /></div>
            </div>
          </Card>
        ))}
      </div>

      <Card
        title="Live Balances"
        action={<button onClick={refreshPortfolio} className="text-xs text-blue-400 hover:underline">Refresh</button>}
      >
        {livePortfolio?.warnings?.length ? (
          <div className="mb-3 text-xs text-amber-400">
            {livePortfolio.warnings.join(' · ')}
          </div>
        ) : null}
        {renderBalanceCards()}
      </Card>

      <Card title="Market Pulse" action={<button className="text-xs text-blue-400 hover:underline" onClick={fetchTickers}>Force Refresh</button>}>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] text-slate-500 uppercase tracking-widest border-b border-slate-800">
                <th className="pb-3 font-bold">Asset</th>
                <th className="pb-3 font-bold text-right">Price</th>
                <th className="pb-3 font-bold text-right">24h Change</th>
                <th className="pb-3 font-bold text-right">Volume</th>
                <th className="pb-3 font-bold text-right">Source</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {isLoadingTickers && (
                <tr>
                  <td colSpan="5" className="py-4 text-center text-slate-500 text-sm">Loading live tickers…</td>
                </tr>
              )}
              {tickerError && !isLoadingTickers && (
                <tr>
                  <td colSpan="5" className="py-4 text-center text-rose-400 text-sm">{tickerError}</td>
                </tr>
              )}
              {!isLoadingTickers && !tickerError && tickers.map((t, i) => {
                const changeUp = (t.change_24h || 0) >= 0;
                const symbol = formatSymbol(t.symbol);
                const volumeVal = Number.isFinite(t.volume_24h) ? t.volume_24h : parseFloat(t.volume_24h || 0);
                return (
                  <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                    <td className="py-3 font-bold font-mono">{symbol}</td>
                    <td className="py-3 font-mono text-right">{formatCurrency(t.price, 4)}</td>
                    <td className={`py-3 font-bold text-right ${changeUp ? THEME.green : THEME.red}`}>
                      {changeUp ? '+' : ''}{formatNumber(t.change_24h, 2)}%
                    </td>
                    <td className="py-3 text-slate-400 text-right">{formatNumber(volumeVal, 0)}</td>
                    <td className="py-3 text-slate-500 text-right text-xs">{t.exchange || 'Binance'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

/**
 * StrategyBuilder: AI-powered strategy creation
 */
const StrategyBuilder = () => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [strategyCode, setStrategyCode] = useState(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    setTimeout(() => {
      setStrategyCode(`// AI-Generated: ${prompt.substring(0, 30)}...\nfunction strategy(data) {\n  const rsi = calcRSI(data, 14);\n  if (rsi < 30) return 'BUY';\n  if (rsi > 70) return 'SELL';\n  return 'HOLD';\n}`);
      setIsGenerating(false);
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      <Card title="Strategy Forge" action={<Sparkles className="text-purple-400" size={20} />}>
        <div className="space-y-4">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your trading strategy in natural language..."
            className="w-full h-32 bg-slate-950 border border-slate-800 rounded-xl p-4 text-sm resize-none placeholder:text-slate-600 focus:ring-2 ring-blue-500/50 outline-none"
          />
          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              {SAVED_STRATEGIES.map((s) => (
                <button key={s} onClick={() => setPrompt(s)} className="px-3 py-1.5 text-[10px] font-bold bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 truncate max-w-[120px]">{s}</button>
              ))}
            </div>
            <button onClick={handleGenerate} disabled={isGenerating || !prompt} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 px-6 py-2.5 rounded-xl text-sm font-bold transition-all">
              {isGenerating ? <Cpu size={16} className="animate-spin" /> : <Zap size={16} />}
              <span>{isGenerating ? 'Generating...' : 'Generate Strategy'}</span>
            </button>
          </div>
        </div>
      </Card>

      {strategyCode && (
        <Card title="Generated Strategy">
          <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-emerald-400 overflow-x-auto">{strategyCode}</pre>
          <div className="flex justify-end space-x-3 mt-4">
            <button className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 rounded-lg">Run Backtest</button>
            <button className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 rounded-lg">Deploy Bot</button>
          </div>
        </Card>
      )}

      {strategyCode && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Backtest PnL', val: '+$12,450', icon: TrendingUp, color: 'text-emerald-400' },
            { label: 'Sharpe Ratio', val: '2.34', icon: BarChart3, color: 'text-blue-400' },
            { label: 'Max Drawdown', val: '-8.2%', icon: TrendingDown, color: 'text-rose-400' },
            { label: 'Win Rate', val: '72.5%', icon: Zap, color: 'text-amber-400' },
          ].map((item, idx) => (
            <div key={idx} className={`p-5 rounded-2xl border ${THEME.card} flex flex-col items-center text-center`}>
              <item.icon className={`mb-3 ${item.color.replace('text-', 'bg-').replace('-400', '-500/10')} p-2 rounded-lg`} size={32} />
              <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">{item.label}</div>
              <div className={`text-xl font-black font-mono ${item.color}`}>{item.val}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * MarketTerminal: Visual trading interface with live charts
 */
const MarketTerminal = () => {
  const chartContainerRef = useRef();
  const chartRef = useRef();
  const [libLoaded, setLibLoaded] = useState(false);
  const [activeOHLC, setActiveOHLC] = useState(null);
  const [selectedCoin, setSelectedCoin] = useState(COINS[0]);
  const [selectedTimeframe, setSelectedTimeframe] = useState(TIMEFRAMES[2]);

  useEffect(() => {
    if (window.LightweightCharts) {
      setLibLoaded(true);
      return;
    }
    const script = document.createElement('script');
    script.id = 'lw-charts-cdn-script';
    script.src = "https://unpkg.com/lightweight-charts@4.1.1/dist/lightweight-charts.standalone.production.js";
    script.async = true;
    script.onload = () => setLibLoaded(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!libLoaded || !chartContainerRef.current || !window.LightweightCharts) return;
    const { createChart, ColorType } = window.LightweightCharts;
    
    if (chartRef.current) { chartRef.current.remove(); }

    const chart = createChart(chartContainerRef.current, {
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#94a3b8', fontSize: 11 },
      grid: { vertLines: { color: '#1e293b' }, horzLines: { color: '#1e293b' } },
      width: chartContainerRef.current.clientWidth,
      height: 500,
      timeScale: { borderVisible: false, timeVisible: true },
    });

    const candlestickSeries = chart.addCandlestickSeries({ upColor: '#10b981', downColor: '#f43f5e', borderVisible: false });
    const rawData = generateOhlcData(200);
    candlestickSeries.setData(rawData);
    chartRef.current = chart;

    chart.subscribeCrosshairMove(param => {
      if (param.time) setActiveOHLC(param.seriesData.get(candlestickSeries));
      else setActiveOHLC(rawData[rawData.length - 1]);
    });

    setActiveOHLC(rawData[rawData.length - 1]);

    const handleResize = () => chart.applyOptions({ width: chartContainerRef.current.clientWidth });
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [libLoaded, selectedCoin, selectedTimeframe]);

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="relative group">
            <select value={selectedCoin} onChange={(e) => setSelectedCoin(e.target.value)} className="bg-slate-900 border border-slate-800 rounded-xl pl-4 pr-10 py-2.5 text-sm font-bold appearance-none outline-none font-mono cursor-pointer">
              {COINS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1">
            {TIMEFRAMES.map((tf) => (
              <button key={tf} onClick={() => setSelectedTimeframe(tf)} className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all ${selectedTimeframe === tf ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>{tf}</button>
            ))}
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-800">
            <Activity size={14} className="text-emerald-500" />
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Live Stream</span>
          </div>
          <button className="p-2 text-slate-500 hover:text-white transition-colors"><Maximize2 size={18} /></button>
        </div>
      </div>

      <div className={`w-full rounded-2xl border ${THEME.card} overflow-hidden p-4 min-h-[550px] relative`}>
        {activeOHLC && (
          <div className="absolute top-6 left-6 z-10 font-mono text-[10px] space-y-1 backdrop-blur-md bg-slate-950/40 p-3 rounded-xl border border-white/5 pointer-events-none">
            <div className="flex items-center space-x-3 mb-2">
              <span className="text-sm font-black text-slate-100 tracking-tight">{selectedCoin}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 uppercase">{selectedTimeframe}</span>
            </div>
            <div className="flex space-x-4">
              <span>O <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.open.toFixed(2)}</span></span>
              <span>H <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.high.toFixed(2)}</span></span>
              <span>L <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.low.toFixed(2)}</span></span>
              <span>C <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.close.toFixed(2)}</span></span>
            </div>
          </div>
        )}
        <div ref={chartContainerRef} className="w-full h-full" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Live Orderbook">
          <div className="text-[11px] font-mono space-y-1">
            <div className="flex justify-between text-slate-600 border-b border-slate-800/50 pb-1 mb-2">
              <span>Price(USDT)</span>
              <span>Amount</span>
            </div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between relative group">
                <div className="absolute inset-0 bg-rose-500/5" style={{width: `${40 + Math.random() * 60}%`}}></div>
                <span className="text-rose-400 relative z-10">{(43292 + (5 - i) * 0.5).toFixed(1)}</span>
                <span className="text-slate-400 relative z-10">{(Math.random() * 2).toFixed(3)}</span>
              </div>
            ))}
            <div className="py-3 text-center text-xl font-black text-slate-100 tracking-tighter">43,291.5</div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex justify-between relative group">
                <div className="absolute inset-0 bg-emerald-500/5 right-0" style={{width: `${30 + Math.random() * 70}%`}}></div>
                <span className="text-emerald-400 relative z-10">{(43291 - i * 0.5).toFixed(1)}</span>
                <span className="text-slate-400 relative z-10">{(Math.random() * 2).toFixed(3)}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Recent Market Trades">
          <div className="text-[11px] font-mono space-y-2 max-h-[220px] overflow-y-auto custom-scrollbar">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="flex justify-between items-center opacity-80 border-b border-slate-800/20 pb-1">
                <span className={i % 3 === 0 ? THEME.red : THEME.green}>${(43290 + Math.random() * 5).toFixed(1)}</span>
                <span className="text-slate-400">{(Math.random() * 0.5).toFixed(4)}</span>
                <span className="text-slate-600">12:44:{10 + i}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

/**
 * BotManager: Control center for strategy execution
 */
const BotManager = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [bots, setBots] = useState([
    { name: 'Solana High-Freq', pair: 'SOLUSDT', status: 'Running', type: 'Live', pnl: '+$1,240', roi: '8.4%', exchange: 'Binance Futures' },
    { name: 'BTC Neutral Grid', pair: 'BTCUSDT', status: 'Running', type: 'Dry Run', pnl: '+$450', roi: '1.2%', exchange: 'Hyperliquid Perps' },
  ]);

  const [newBot, setNewBot] = useState({
    name: '', coin: COINS[0], orderSize: '1000', leverage: '10', accountSize: '5000', strategy: SAVED_STRATEGIES[0], type: 'Dry Run', exchange: EXCHANGES[0]
  });

  const handleDeploy = (e) => {
    e.preventDefault();
    const botToDeploy = { ...newBot, name: newBot.name || `${newBot.strategy.split(' ')[0]} ${newBot.coin.split('/')[0]}`, status: 'Running', pnl: '$0.00', roi: '0.00%' };
    setBots([botToDeploy, ...bots]);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-in zoom-in-95 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black tracking-tight">Bot Command</h2>
          <p className="text-xs text-slate-500">Real-time execution monitoring</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 px-5 py-2.5 rounded-2xl text-sm font-bold shadow-lg shadow-blue-500/20 transition-all active:scale-95">
          <Plus size={18} /><span>New Strategy Bot</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bots.map((bot, idx) => (
          <Card key={idx} title={bot.name} action={<MoreHorizontal size={18} className="text-slate-500 cursor-pointer" />}>
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Market Context</span>
                  <span className="text-lg font-black font-mono">{bot.pair}</span>
                </div>
                <div className="text-right space-y-1">
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Performance</span>
                  <span className={`text-lg font-black font-mono ${bot.pnl.startsWith('+') ? THEME.green : THEME.red}`}>{bot.pnl} <span className="text-xs opacity-60">({bot.roi})</span></span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Exchange</div>
                  <div className="text-xs font-bold truncate text-white">{bot.exchange}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800">
                  <div className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Executions</div>
                  <div className="text-sm font-mono font-bold text-white">1,842</div>
                </div>
              </div>
              <div className="flex items-center space-x-3 pt-4 border-t border-slate-800/50">
                <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${bot.type === 'Live' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-slate-800 text-slate-400'}`}>
                  {bot.type}
                </div>
                <div className="flex-1"></div>
                <button className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition-all"><Pause size={18} /></button>
                <button className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition-all"><LineChart size={18} /></button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center">
              <h3 className="text-lg font-bold">Deploy New Bot</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleDeploy} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Exchange</label>
                  <select value={newBot.exchange} onChange={(e) => setNewBot({...newBot, exchange: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold appearance-none cursor-pointer">
                    {EXCHANGES.map(ex => <option key={ex}>{ex}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Execution Mode</label>
                  <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1">
                    {['Dry Run', 'Live'].map(mode => (
                      <button key={mode} type="button" onClick={() => setNewBot({...newBot, type: mode})} className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${newBot.type === mode ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500'}`}>{mode}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Asset Pair</label>
                  <select value={newBot.coin} onChange={(e) => setNewBot({...newBot, coin: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold appearance-none cursor-pointer font-mono">
                    {COINS.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Strategy</label>
                  <select value={newBot.strategy} onChange={(e) => setNewBot({...newBot, strategy: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold appearance-none cursor-pointer">
                    {SAVED_STRATEGIES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Size (USDT)</label>
                  <input type="number" value={newBot.orderSize} onChange={e => setNewBot({...newBot, orderSize: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold font-mono" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Leverage</label>
                  <input type="number" value={newBot.leverage} onChange={e => setNewBot({...newBot, leverage: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold font-mono" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Allocation</label>
                  <input type="number" value={newBot.accountSize} onChange={e => setNewBot({...newBot, accountSize: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-bold font-mono" />
                </div>
              </div>
              <button type="submit" className={`w-full font-black py-4 rounded-2xl transition-all shadow-lg active:scale-[0.98] mt-4 tracking-widest ${newBot.type === 'Live' ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/20' : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/20'}`}>
                {newBot.type === 'Live' ? 'INITIALIZE LIVE BOT' : 'DEPLOY DRY RUN BOT'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * AIAnalysis: Sentiment engine and oracle metrics
 */
const AIAnalysis = () => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div className="lg:col-span-2 space-y-6">
      <Card title="Neural Sentiment Analysis" action={<BrainCircuit className="text-purple-400" size={20} />}>
        <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
          <p className="text-lg font-medium text-slate-100">Market health is <span className="text-emerald-400 font-black">Bullish</span>.</p>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex flex-col items-center">
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-2 tracking-widest">Fear & Greed</div>
              <div className="text-2xl font-black text-amber-400 font-mono">74</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex flex-col items-center">
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-2 tracking-widest">Volatility</div>
              <div className="text-2xl font-black text-blue-400 font-mono">Med</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex flex-col items-center">
              <div className="text-[10px] text-slate-500 font-bold uppercase mb-2 tracking-widest">Conviction</div>
              <div className="text-2xl font-black text-emerald-400 font-mono">High</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  </div>
);

/**
 * Settings: Account management
 */
const SettingsPage = ({ livePortfolio, isLoadingPortfolio, portfolioError, refreshPortfolio }) => {
  const exchanges = livePortfolio?.exchanges || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <Card
        title="Account Management"
        action={
          <button onClick={refreshPortfolio} className="text-xs text-blue-400 hover:underline">
            Refresh
          </button>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-slate-400">Connected exchange accounts and live status.</p>
          {portfolioError && <div className="text-rose-400 text-sm">{portfolioError}</div>}
          {isLoadingPortfolio && !exchanges.length && (
            <div className="text-slate-400 text-sm">Loading connection status…</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exchanges.map((ex, idx) => {
              const isConnected = (ex.balances?.length || 0) > 0 || (ex.total_usd ?? 0) > 0;
              return (
                <div key={`${ex.exchange}-${idx}`} className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2">
                  <div className="flex items-center space-x-3 mb-1">
                    <Globe size={20} className="text-blue-400" />
                    <div>
                      <div className="font-bold">{ex.exchange}</div>
                      <div className="text-[11px] text-slate-500">{ex.account_type || 'Spot'}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Status</span>
                    <span className={`font-bold ${isConnected ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isConnected ? 'Live' : 'Disconnected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Balance</span>
                    <span className="font-mono text-slate-100">{formatCurrency(ex.total_usd || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Assets</span>
                    <span>{ex.balances?.length || 0}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">Last synced: {ex.last_synced ? new Date(ex.last_synced).toLocaleTimeString() : '—'}</div>
                </div>
              );
            })}
            {!exchanges.length && !isLoadingPortfolio && !portfolioError && (
              <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 text-sm text-slate-500">
                No exchanges detected. Confirm API keys are configured on the server.
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

/**
 * Main App Structure with React Router
 */
const App = () => {
  const location = useLocation();

  const [livePortfolio, setLivePortfolio] = useState(null);
  const [isPortfolioLoading, setIsPortfolioLoading] = useState(false);
  const [portfolioError, setPortfolioError] = useState('');

  const fetchPortfolio = useCallback(async () => {
    setIsPortfolioLoading(true);
    try {
      const { data } = await axios.get('/api/v1/portfolio/live');
      setLivePortfolio(data);
      setPortfolioError('');
    } catch (err) {
      setPortfolioError('Unable to fetch live balances');
    } finally {
      setIsPortfolioLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortfolio();
    const interval = setInterval(fetchPortfolio, 20000);
    return () => clearInterval(interval);
  }, [fetchPortfolio]);
  
  const getActiveTab = () => {
    const path = location.pathname;
    if (path === '/' || path === '/dashboard') return 'dashboard';
    if (path === '/strategy') return 'strategy';
    if (path === '/terminal') return 'terminal';
    if (path === '/bots') return 'bots';
    if (path === '/analysis') return 'analysis';
    if (path === '/settings') return 'settings';
    return 'dashboard';
  };

  const activeTab = getActiveTab();

  return (
    <div className={`flex h-screen ${THEME.bg} ${THEME.text} font-sans selection:bg-blue-500/30 overflow-hidden`}>
      <aside className="w-72 border-r border-slate-800 p-6 flex flex-col space-y-10 bg-slate-950/50 backdrop-blur-3xl z-30">
        <Link to="/dashboard" className="flex items-center space-x-4 px-2 cursor-pointer">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-blue-500/20">
            <ShieldCheck className="text-white" size={28} />
          </div>
          <div>
            <div className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 uppercase">TITANIUM</div>
            <div className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em] -mt-1">Terminal v1.0.7</div>
          </div>
        </Link>
        <nav className="flex-1 space-y-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/dashboard" active={activeTab === 'dashboard'} />
          <SidebarItem icon={BrainCircuit} label="AI Strategy Forge" to="/strategy" active={activeTab === 'strategy'} />
          <SidebarItem icon={Terminal} label="Market Terminal" to="/terminal" active={activeTab === 'terminal'} />
          <SidebarItem icon={Bot} label="Bot Command" to="/bots" active={activeTab === 'bots'} />
          <SidebarItem icon={LineChart} label="AI Market Analysis" to="/analysis" active={activeTab === 'analysis'} />
        </nav>
        <div className="pt-6 border-t border-slate-800">
          <SidebarItem icon={Settings} label="Accounts Mgmt" to="/settings" active={activeTab === 'settings'} />
        </div>
      </aside>

      <div className="flex-1 flex flex-col relative h-full">
        <header className="h-20 border-b border-slate-800 flex items-center justify-between px-10 bg-slate-950/60 backdrop-blur-xl z-20">
          <div className="text-sm font-bold text-slate-200 capitalize tracking-wide">{activeTab} Space</div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3 bg-slate-900/50 px-4 py-2 border border-slate-800 rounded-2xl shadow-inner transition-all hover:bg-slate-900">
              <Wallet size={16} className="text-blue-500" />
              <span className="text-sm font-black font-mono">
                {isPortfolioLoading ? 'Loading…' : formatCurrency(livePortfolio?.aggregated_usd ?? 0)}
              </span>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-10 max-w-[1400px] mx-auto pb-32">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route
                path="/dashboard"
                element={(
                  <Dashboard
                    livePortfolio={livePortfolio}
                    refreshPortfolio={fetchPortfolio}
                    isLoadingPortfolio={isPortfolioLoading}
                    portfolioError={portfolioError}
                  />
                )}
              />
              <Route path="/strategy" element={<StrategyBuilder />} />
              <Route path="/terminal" element={<MarketTerminal />} />
              <Route path="/bots" element={<BotManager />} />
              <Route path="/analysis" element={<AIAnalysis />} />
              <Route
                path="/settings"
                element={(
                  <SettingsPage
                    livePortfolio={livePortfolio}
                    isLoadingPortfolio={isPortfolioLoading}
                    portfolioError={portfolioError}
                    refreshPortfolio={fetchPortfolio}
                  />
                )}
              />
            </Routes>
          </div>
        </main>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; } 
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } 
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #334155; }
      `}</style>
    </div>
  );
};

export default App;
