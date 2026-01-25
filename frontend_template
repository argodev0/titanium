import React, { useState, useEffect, useRef } from 'react';
import { 
  TrendingUp, TrendingDown, LayoutDashboard, BrainCircuit, LineChart, 
  Bot, ShieldCheck, History, Settings, Zap, Search, Wallet, 
  Play, Pause, Plus, MoreHorizontal, Cpu, Sparkles, Terminal,
  ExternalLink, ArrowUpRight, ArrowDownRight, ChevronDown, Clock, Coins, Layers,
  Maximize2, Activity, X, Globe, BarChart3
} from 'lucide-react';

/**
 * TITANIUM TRADING PLATFORM - INTEGRATION BLUEPRINT
 * Version: 1.0.7 (Account Visual Update)
 * * Technical Note: This file serves as the frontend architecture. 
 * Comments marked with [BACKEND] indicate points where API calls 
 * (REST/WebSocket) should be integrated.
 */

// --- Global Theme & Types ---
// UI Color palette configuration for consistent branding across modules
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
// [BACKEND]: These should ideally be fetched from a /api/config or /api/exchanges endpoint
const COINS = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'NEAR/USDT', 'AVAX/USDT', 'LINK/USDT'];
const TIMEFRAMES = ['1m', '5m', '15m', '1H', '4H', '1D'];
const EXCHANGES = ['Binance Futures', 'Hyperliquid Perps'];
const SAVED_STRATEGIES = [
  'RSI Mean Reversion v2',
  'MACD Scalper Pro',
  'Bollinger Breakout Base',
  'Whale Shadow Tracker'
];

// --- Mock Data Generators ---

/**
 * generateMockTickers: Simulates 24h ticker data.
 * [BACKEND]: Replace with WebSocket stream (Binance: !ticker@arr / Hyperliquid: webData).
 */
const generateMockTickers = (count) => {
  const symbols = ['BTC', 'ETH', 'SOL', 'NEAR', 'AVAX', 'LINK', 'DOT', 'MATIC', 'ADA', 'ARB'];
  return Array.from({ length: count }).map((_, i) => ({
    symbol: symbols[i % symbols.length] + 'USDT',
    price: (Math.random() * 50000).toFixed(2),
    change: (Math.random() * 20 - 10).toFixed(2),
    volume: (Math.random() * 1000).toFixed(1) + 'M',
    exchange: i % 2 === 0 ? 'Binance' : 'Hyperliquid'
  })).sort((a, b) => b.change - a.change);
};

/**
 * generateOhlcData: Simulates historical K-line data.
 * [BACKEND]: Replace with REST call to GET /api/market/history
 */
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

/**
 * SidebarItem: Navigational trigger
 */
const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active ? 'bg-blue-600/10 text-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.1)]' : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium text-sm">{label}</span>
  </button>
);

/**
 * Card: Standard UI container for data widgets
 */
const Card = ({ children, title, action, className = "" }) => (
  <div className={`rounded-2xl border p-5 ${THEME.card} backdrop-blur-md ${className}`}>
    <div className="flex justify-between items-center mb-4">
      <h3 className="font-semibold text-slate-200">{title}</h3>
      {action}
    </div>
    {children}
  </div>
);

// --- Pages ---

/**
 * Dashboard: High-level market and account overview.
 */
const Dashboard = () => {
  const [tickers, setTickers] = useState(generateMockTickers(10));
  
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-700">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ACCOUNT BALANCE CARD: Aggregates total and per-exchange balances */}
        {/* [BACKEND]: Fetch detailed allocation from GET /api/user/portfolio */}
        <Card title="Account Overview">
          <div className="space-y-6">
            {/* TOTAL SECTION: The main portfolio valuation */}
            <div className="flex justify-between items-end">
              <div>
                <span className={`${THEME.muted} text-[10px] font-bold uppercase tracking-widest block mb-1`}>Total Net Worth</span>
                <span className="text-3xl font-black font-mono tracking-tighter text-white leading-none">$124,592.10</span>
              </div>
              <div className="flex flex-col items-end">
                <span className={`${THEME.green} text-xs font-bold`}>+12.4%</span>
                <span className="text-[9px] text-slate-600 font-bold uppercase">30D Change</span>
              </div>
            </div>

            {/* EXCHANGE BREAKDOWN SECTION: Two-column grid for specific exchange balances */}
            {/* [BACKEND]: Map these fields to specific exchange sub-accounts/wallets */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/50">
               <div className="space-y-1">
                 <div className="flex items-center space-x-1.5 mb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Binance</span>
                 </div>
                 <div className="text-sm font-black font-mono text-slate-200">$84,201.50</div>
                 <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500" style={{ width: '68%' }}></div>
                 </div>
               </div>

               <div className="space-y-1">
                 <div className="flex items-center space-x-1.5 mb-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase">Hyperliquid</span>
                 </div>
                 <div className="text-sm font-black font-mono text-slate-200">$40,390.60</div>
                 <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: '32%' }}></div>
                 </div>
               </div>
            </div>

            {/* BOT ACTIVITY INDICATOR: Summary of operational state */}
            <div className="flex justify-between items-center text-[10px] pt-2">
              <span className="flex items-center text-slate-400 font-medium">
                <ShieldCheck size={12} className="mr-1 text-blue-500" /> API Secured
              </span>
              <span className="text-slate-500">
                <strong className="text-white">8</strong> Active Bots
              </span>
            </div>
          </div>
        </Card>

        {/* QUICK ACTIONS: Manual execution and deployment shortcuts */}
        <Card title="Quick Action">
          <div className="grid grid-cols-2 gap-3 h-full">
            <button className="flex flex-col items-center justify-center p-3 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 hover:bg-blue-600 hover:text-white transition-all group">
              <Zap size={20} className="mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold uppercase tracking-tight">Fast Trade</span>
            </button>
            <button className="flex flex-col items-center justify-center p-3 rounded-xl bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all group">
              <Bot size={20} className="mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-bold uppercase tracking-tight">Deploy AI</span>
            </button>
          </div>
        </Card>

        {/* CONNECTION MONITOR: Real-time API status */}
        <Card title="Exchange Status">
          <div className="space-y-3">
            {['Binance', 'Hyperliquid'].map(ex => (
              <div key={ex} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/30">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                  <span className="text-sm font-medium">{ex}</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Live v3</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* TOP MARKET MOVERS: Categorized gainers/losers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="24h Gainers" action={<TrendingUp size={16} className="text-emerald-500" />}>
          <div className="space-y-2">
            {tickers.filter(t => t.change > 0).slice(0, 5).map(ticker => (
              <div key={ticker.symbol} className="flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500"><ArrowUpRight size={16} /></div>
                  <div>
                    <div className="font-bold text-sm tracking-tight font-mono">{ticker.symbol}</div>
                    <div className="text-[10px] text-slate-500 uppercase">{ticker.exchange}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm">${ticker.price}</div>
                  <div className={`text-xs font-bold ${THEME.green}`}>+{ticker.change}%</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="24h Losers" action={<TrendingDown size={16} className="text-rose-500" />}>
          <div className="space-y-2">
            {tickers.filter(t => t.change < 0).slice(0, 5).map(ticker => (
              <div key={ticker.symbol} className="flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-rose-500/10 text-rose-500"><ArrowDownRight size={16} /></div>
                  <div>
                    <div className="font-bold text-sm tracking-tight font-mono">{ticker.symbol}</div>
                    <div className="text-[10px] text-slate-500 uppercase">{ticker.exchange}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm">${ticker.price}</div>
                  <div className={`text-xs font-bold ${THEME.red}`}>{ticker.change}%</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

/**
 * StrategyBuilder: Logic for AI-assisted strategy Forge.
 */
const StrategyBuilder = () => {
  const [prompt, setPrompt] = useState(''); 
  const [isAnalyzing, setIsAnalyzing] = useState(false); 
  const [backtestResult, setBacktestResult] = useState(null); 
  
  const [selectedCoin, setSelectedCoin] = useState(COINS[0]);
  const [timeframe, setTimeframe] = useState(TIMEFRAMES[2]); 
  const [orderSize, setOrderSize] = useState('1000');
  const [duration, setDuration] = useState('30'); 
  const [selectedStrategy, setSelectedStrategy] = useState('None (New Strategy)');

  const runBacktest = () => {
    if (!prompt.trim() && selectedStrategy === 'None (New Strategy)') return;
    setIsAnalyzing(true);
    setTimeout(() => {
      setBacktestResult({
        profit: '+24.5%',
        drawdown: '4.2%',
        trades: 156,
        sharpe: 2.1
      });
      setIsAnalyzing(false);
    }, 2000);
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-500">
      <Card title="AI Strategy Forge" action={<Sparkles className="text-purple-400" size={18} />}>
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* PARAMETER SELECTORS: [BACKEND] Use these as variables for backtest engine queries */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center">
                <Coins size={10} className="mr-1" /> Asset Pair
              </label>
              <select value={selectedCoin} onChange={(e) => setSelectedCoin(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold appearance-none outline-none transition-all cursor-pointer">
                {COINS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center">
                <Clock size={10} className="mr-1" /> Timeframe
              </label>
              <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold appearance-none outline-none transition-all cursor-pointer">
                {TIMEFRAMES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1 flex items-center">
                <Zap size={10} className="mr-1" /> Size (USDT)
              </label>
              <input type="number" value={orderSize} onChange={(e) => setOrderSize(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold font-mono outline-none" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Duration (Days)</label>
              <input type="number" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold font-mono outline-none" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Template</label>
              <select value={selectedStrategy} onChange={(e) => setSelectedStrategy(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold appearance-none outline-none transition-all cursor-pointer">
                <option value="None (New Strategy)">None (New Strategy)</option>
                {SAVED_STRATEGIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-slate-800/50">
            <div className="relative">
              <textarea 
                className="w-full h-40 bg-slate-950/30 border border-slate-800 rounded-2xl p-4 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none transition-all placeholder:text-slate-600 shadow-inner"
                placeholder="Describe your strategy logic to Gemini..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
              <div className="absolute bottom-4 right-4 text-[10px] text-slate-600 font-mono uppercase tracking-widest bg-slate-950/80 px-2 py-1 rounded-md backdrop-blur-sm">
                Gemini 3.0 Flash Engine
              </div>
            </div>
            <button onClick={runBacktest} disabled={isAnalyzing} className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/20">
              {isAnalyzing ? <Cpu className="animate-spin" size={20} /> : <Zap size={20} />}
              <span>{isAnalyzing ? 'Processing Engine...' : 'Compile & Start Backtest'}</span>
            </button>
          </div>
        </div>
      </Card>

      {backtestResult && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-in zoom-in-95 duration-500">
          {[
            { label: 'Net Profit', val: backtestResult.profit, color: THEME.green, icon: TrendingUp },
            { label: 'Max Drawdown', val: backtestResult.drawdown, color: THEME.red, icon: TrendingDown },
            { label: 'Total Trades', val: backtestResult.trades, color: 'text-slate-200', icon: History },
            { label: 'Sharpe Ratio', val: backtestResult.sharpe, color: 'text-blue-400', icon: ShieldCheck },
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
 * MarketTerminal: Visual trading interface with live charts.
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
 * BotManager: Control center for strategy execution.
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
 * AIAnalysis: Sentiment engine and oracle metrics.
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
 * Main App Structure: Orchestrates navigation and global layout.
 */
const App = () => {
  const [activeTab, setActiveTab] = useState('dashboard'); 
  
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'strategy': return <StrategyBuilder />;
      case 'terminal': return <MarketTerminal />;
      case 'bots': return <BotManager />;
      case 'analysis': return <AIAnalysis />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className={`flex h-screen ${THEME.bg} ${THEME.text} font-sans selection:bg-blue-500/30 overflow-hidden`}>
      <aside className="w-72 border-r border-slate-800 p-6 flex flex-col space-y-10 bg-slate-950/50 backdrop-blur-3xl z-30">
        <div className="flex items-center space-x-4 px-2" onClick={() => setActiveTab('dashboard')} style={{ cursor: 'pointer' }}>
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-blue-500/20">
            <ShieldCheck className="text-white" size={28} />
          </div>
          <div>
            <div className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 uppercase">TITANIUM</div>
            <div className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em] -mt-1">Terminal v1.0.7</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <SidebarItem icon={BrainCircuit} label="AI Strategy Forge" active={activeTab === 'strategy'} onClick={() => setActiveTab('strategy')} />
          <SidebarItem icon={Terminal} label="Market Terminal" active={activeTab === 'terminal'} onClick={() => setActiveTab('terminal')} />
          <SidebarItem icon={Bot} label="Bot Command" active={activeTab === 'bots'} onClick={() => setActiveTab('bots')} />
          <SidebarItem icon={LineChart} label="AI Market Analysis" active={activeTab === 'analysis'} onClick={() => setActiveTab('analysis')} />
        </nav>
        <div className="pt-6 border-t border-slate-800">
          <SidebarItem icon={Settings} label="Accounts Mgmt" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </div>
      </aside>

      <div className="flex-1 flex flex-col relative h-full">
        <header className="h-20 border-b border-slate-800 flex items-center justify-between px-10 bg-slate-950/60 backdrop-blur-xl z-20">
          <div className="text-sm font-bold text-slate-200 capitalize tracking-wide">{activeTab} Space</div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3 bg-slate-900/50 px-4 py-2 border border-slate-800 rounded-2xl shadow-inner transition-all hover:bg-slate-900">
              <Wallet size={16} className="text-blue-500" />
              <span className="text-sm font-black font-mono">$124,592</span>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-10 max-w-[1400px] mx-auto pb-32">
            {renderContent()}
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