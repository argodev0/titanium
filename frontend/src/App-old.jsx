import React, { useState, useEffect, useRef } from 'react';
import { 
  TrendingUp, TrendingDown, LayoutDashboard, BrainCircuit, LineChart, 
  Bot, ShieldCheck, History, Settings, Zap, Wallet, 
  Plus, MoreHorizontal, Cpu, Sparkles, Terminal, Menu, X,
  ArrowUpRight, ArrowDownRight, ChevronDown, Clock, Coins,
  Maximize2, Activity, Send, User, Pause, LogOut, Home
} from 'lucide-react';

// Import new components
import AccountsTab from './components/AccountsTab';
import PortfolioTab from './components/PortfolioTab';
import BotsTab from './components/BotsTab';
import MarketTerminal from './components/MarketTerminal';
import { portfolioService, marketService } from './services/api';

/**
 * TITANIUM TRADING PLATFORM - v1.0.9 TSX
 * AI-powered algorithmic trading with real-time market data
 * Full component integration with backend APIs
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
const STRATEGIES = [
  'RSI Mean Reversion v2',
  'MACD Scalper Pro',
  'Bollinger Breakout Base',
  'Whale Shadow Tracker'
];

// --- Helper Functions ---
// Using centralized API service instead of direct fetch

// WebSocket connection for market data streaming
const connectMarketStream = (onData) => {
  return marketService.connectMarketStream(onData, (error) => {
    console.error('Market stream error:', error);
  });
};


// --- Main Component ---
export default function TitaniumApp() {
  // State Management
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState('BTC/USDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1H');
  const [tickers, setTickers] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [balances, setBalances] = useState(null);
  const [activeBots, setActiveBots] = useState([]);
  const [activeOHLC, setActiveOHLC] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [forgePrompt, setForgePrompt] = useState('');
  const [backtestResult, setBacktestResult] = useState(null);
  const [deployConfig, setDeployConfig] = useState({
    exchange: EXCHANGES[0],
    pair: COINS[0],
    strategy: STRATEGIES[0],
    mode: 'Dry Run',
    size: 100
  });

  // Refs
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const chatEndRef = useRef(null);
  const wsRef = useRef(null);

  // --- EFFECTS ---

  // Initialize Ticker Stream and Balance Fetching
  useEffect(() => {
    const loadTickers = async () => {
      const data = await fetchMarketTickers();
      if (data && Array.isArray(data)) {
        setTickers(data);
      }
    };

    const loadPortfolioData = async () => {
      const portfolioData = await fetchLivePortfolio();
      if (portfolioData) {
        setPortfolio(portfolioData);
      }
      const balanceData = await fetchAllBalances();
      if (balanceData) {
        setBalances(balanceData);
      }
    };

    // Initial load
    loadTickers();
    loadPortfolioData();

    // Setup intervals for periodic updates
    const tickerInterval = setInterval(loadTickers, 5000);
    const portfolioInterval = setInterval(loadPortfolioData, 10000);

    return () => {
      clearInterval(tickerInterval);
      clearInterval(portfolioInterval);
    };
  }, []);

  // Connect to WebSocket market stream
  useEffect(() => {
    const handleMarketData = (data) => {
      // Update ticker or portfolio with real-time data
      console.log('Real-time market data:', data);
    };

    wsRef.current = connectMarketStream(handleMarketData);

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);


  // Initialize Chart when Terminal is active
  useEffect(() => {
    if (activeTab === 'terminal' && chartContainerRef.current) {
      if (chartRef.current) chartRef.current.remove();

      const chart = createChart(chartContainerRef.current, {
        layout: { 
          background: { type: ColorType.Solid, color: 'transparent' }, 
          textColor: '#94a3b8', 
          fontSize: 11 
        },
        grid: { 
          vertLines: { color: '#1e293b' }, 
          horzLines: { color: '#1e293b' } 
        },
        width: chartContainerRef.current.clientWidth,
        height: 500,
        timeScale: { borderVisible: false, timeVisible: true },
      });

      const candlestickSeries = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#f43f5e',
        borderVisible: false
      });

      // Use placeholder data - real data should be fetched from /api/v1/market/candles
      const data = [];
      let time = Math.floor(Date.now() / 1000) - 3600;
      for (let i = 0; i < 60; i++) {
        const open = 42000 + Math.random() * 500;
        const close = open + (Math.random() - 0.5) * 200;
        data.push({
          time,
          open,
          high: Math.max(open, close) + Math.random() * 100,
          low: Math.min(open, close) - Math.random() * 100,
          close
        });
        time += 60;
      }
      candlestickSeries.setData(data);
      chartRef.current = chart;

      // Initial Legend Data
      setActiveOHLC(data[data.length - 1]);

      chart.subscribeCrosshairMove(param => {
        if (param.time) {
          const price = param.seriesData.get(candlestickSeries);
          if (price) setActiveOHLC(price);
        } else {
          setActiveOHLC(data[data.length - 1]);
        }
      });

      const handleResize = () => {
        if (chartContainerRef.current) {
          chart.applyOptions({ width: chartContainerRef.current.clientWidth });
        }
      };
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('resize', handleResize);
        chart.remove();
      };
    }
  }, [activeTab, selectedCoin, selectedTimeframe]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // --- EVENT HANDLERS ---

  const handleDeployBot = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/v1/bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: localStorage.getItem('user_id'),
          strategy_id: deployConfig.strategy,
          account_id: localStorage.getItem('account_id'),
          name: `${deployConfig.strategy.split(' ')[0]} ${deployConfig.pair.split('/')[0]}`,
          symbol: deployConfig.pair.replace('/', ''),
          order_size: deployConfig.size,
          leverage: 1,
          max_allocation: 0.1,
          execution_mode: deployConfig.mode.toLowerCase().replace(' ', '_')
        })
      });

      if (!response.ok) {
        console.error('Failed to deploy bot');
        return;
      }

      const botData = await response.json();
      setActiveBots([botData, ...activeBots]);
      setIsDeployModalOpen(false);
      setActiveTab('bots');
    } catch (error) {
      console.error('Bot deployment error:', error);
    }
  };

  const handleRunBacktest = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/v1/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          strategy_id: deployConfig.strategy,
          symbol: deployConfig.pair.replace('/', ''),
          timeframe: selectedTimeframe,
          duration: 30,
          parameters: {}
        })
      });

      if (!response.ok) {
        console.error('Backtest failed');
        setIsAnalyzing(false);
        return;
      }

      const result = await response.json();
      setBacktestResult(result);
    } catch (error) {
      console.error('Backtest error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    setChatMessages(prev => [...prev, { role: 'user', content: chatInput }]);
    const tempInput = chatInput;
    setChatInput('');

    setTimeout(() => {
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: `Analysis of "${tempInput}" suggests strong accumulation. On-chain metrics indicate whale movement towards ${selectedCoin.split('/')[0]} wallets.`
      }]);
    }, 1000);
  };

  // --- RENDER HELPERS ---

  const renderSidebarItem = (id, icon, label) => (
    <button
      onClick={() => { setActiveTab(id); setIsMobileMenuOpen(false); }}
      className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${
        activeTab === id
          ? 'bg-blue-600/10 text-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.1)] border border-blue-500/20'
          : 'text-slate-500 hover:bg-slate-800/50 hover:text-slate-300'
      }`}
    >
      {React.createElement(icon, { size: 20 })}
      <span className="font-medium text-sm">{label}</span>
    </button>
  );

  return (
    <div className={`flex h-screen ${THEME.bg} ${THEME.text} font-sans selection:bg-blue-500/30 overflow-hidden`}>
      {/* MOBILE OVERLAY */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/80 z-40 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-800 p-6 flex flex-col space-y-10
        bg-slate-950/95 backdrop-blur-3xl transform transition-transform duration-300
        md:relative md:translate-x-0 md:bg-slate-950/50
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex justify-between items-center px-2">
          <div className="flex items-center space-x-4 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-blue-500/20">
              <ShieldCheck className="text-white" size={28} />
            </div>
            <div>
              <div className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 uppercase">TITANIUM</div>
              <div className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em] -mt-1">v1.0.8 TSX</div>
            </div>
          </div>
          <button className="md:hidden text-slate-500" onClick={() => setIsMobileMenuOpen(false)}>
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-4 mb-4">Operations</div>
          {renderSidebarItem('dashboard', LayoutDashboard, 'Dashboard')}
          {renderSidebarItem('strategy', BrainCircuit, 'AI Strategy Forge')}
          {renderSidebarItem('terminal', Terminal, 'Market Terminal')}
          {renderSidebarItem('bots', Bot, 'Bot Command')}

          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-4 mb-4 mt-8">Intelligence</div>
          {renderSidebarItem('analysis', LineChart, 'AI Market Analysis')}
        </nav>

        <div className="pt-6 border-t border-slate-800">
          {renderSidebarItem('analysis', Settings, 'Accounts Mgmt')}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col relative h-full w-full">
        <header className="h-16 md:h-20 border-b border-slate-800 flex items-center justify-between px-4 md:px-10 bg-slate-950/60 backdrop-blur-xl z-20">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-slate-400" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={24} />
            </button>
            <div className="text-sm font-bold text-slate-200 capitalize tracking-wide">{activeTab.replace('-', ' ')} Space</div>
          </div>

          <div className="flex items-center space-x-3 md:space-x-6">
            <div className="hidden lg:flex items-center space-x-6 mr-6 border-r border-slate-800 pr-6">
              <div className="flex flex-col items-end">
                <span className="text-[9px] text-slate-600 uppercase font-bold tracking-tighter">Gas Price</span>
                <span className="text-xs font-mono font-bold text-slate-300">12.4</span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[9px] text-slate-600 uppercase font-bold tracking-tighter">Latency</span>
                <span className="text-xs font-mono font-bold text-emerald-500">24ms</span>
              </div>
            </div>
            <div className="flex items-center space-x-2 md:space-x-3 bg-slate-900/50 px-3 py-1.5 md:px-4 md:py-2 border border-slate-800 rounded-2xl shadow-inner cursor-pointer hover:bg-slate-900 transition-all">
              <Wallet size={16} className="text-blue-500" />
              <span className="text-xs md:text-sm font-black font-mono">
                {balances ? `$${(
                  (balances.spot?.total || 0) + 
                  (balances.margin?.total || 0) + 
                  (balances.futures?.total || 0)
                ).toFixed(2)}` : '$0.00'}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto custom-scrollbar bg-gradient-to-br from-slate-950 via-slate-950 to-blue-900/10">
          <div className="p-4 md:p-10 max-w-[1400px] mx-auto pb-32">

            {/* DASHBOARD TAB */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Account Overview */}
                  <Card title="Account Overview">
                    <div className="space-y-6">
                      <div className="flex justify-between items-end">
                        <div>
                          <span className="text-slate-400 text-[10px] font-bold uppercase tracking-widest block mb-1">Total Net Worth</span>
                          <span className="text-2xl md:text-3xl font-black font-mono tracking-tighter text-white leading-none">
                            {balances ? `$${(
                              (balances.spot?.total || 0) + 
                              (balances.margin?.total || 0) + 
                              (balances.futures?.total || 0)
                            ).toFixed(2)}` : 'Loading...'}
                          </span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-emerald-400 text-xs font-bold">
                            {balances && balances.futures?.unrealized_pnl ? 
                              `${balances.futures.unrealized_pnl > 0 ? '+' : ''}${balances.futures.unrealized_pnl.toFixed(2)}%` 
                              : '0.00%'}
                          </span>
                          <span className="text-[9px] text-slate-600 font-bold uppercase">Unrealized P&L</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/50">
                        <ExchangeBalance 
                          name="Spot" 
                          color="bg-amber-500" 
                          amount={balances ? `$${(balances.spot?.total || 0).toFixed(2)}` : '$0.00'} 
                          width={balances ? Math.round(((balances.spot?.total || 0) / ((balances.spot?.total || 0) + (balances.margin?.total || 0) + (balances.futures?.total || 0))) * 100) + '%' : '0%'} 
                        />
                        <ExchangeBalance 
                          name="Futures" 
                          color="bg-blue-500" 
                          amount={balances ? `$${(balances.futures?.total || 0).toFixed(2)}` : '$0.00'} 
                          width={balances ? Math.round(((balances.futures?.total || 0) / ((balances.spot?.total || 0) + (balances.margin?.total || 0) + (balances.futures?.total || 0))) * 100) + '%' : '0%'} 
                        />
                      </div>
                    </div>
                  </Card>

                  {/* Quick Actions */}
                  <Card title="Quick Action">
                    <div className="grid grid-cols-2 gap-3 h-32">
                      <ActionButton icon={Zap} label="Fast Trade" color="blue" />
                      <ActionButton icon={Bot} label="Deploy AI" color="emerald" onClick={() => setActiveTab('strategy')} />
                    </div>
                  </Card>

                  {/* Exchange Status */}
                  <Card title="Exchange Status">
                    <div className="space-y-3">
                      {EXCHANGES.map(ex => (
                        <div key={ex} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/30">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                            <span className="text-sm font-medium text-slate-300">{ex.split(' ')[0]}</span>
                          </div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">Live v3</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                {/* Ticker Lists */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <TickerList title="24h Gainers" type="gainers" tickers={tickers} />
                  <TickerList title="24h Losers" type="losers" tickers={tickers} />
                </div>
              </div>
            )}

            {/* STRATEGY FORGE TAB */}
            {activeTab === 'strategy' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <Card title="AI Strategy Forge" action={<Sparkles className="text-purple-400" size={18} />}>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                    <SelectInput label="Asset Pair" icon={Coins} options={COINS} value={deployConfig.pair} onChange={(v) => setDeployConfig({...deployConfig, pair: v})} />
                    <SelectInput label="Timeframe" icon={Clock} options={TIMEFRAMES} value={selectedTimeframe} onChange={setSelectedTimeframe} />
                    <NumberInput label="Size (USDT)" icon={Zap} value={deployConfig.size} onChange={(v) => setDeployConfig({...deployConfig, size: Number(v)})} />
                    <NumberInput label="Duration (Days)" value={30} onChange={()=>{}} />
                    <SelectInput label="Template" options={['None (New Strategy)', ...STRATEGIES]} value={deployConfig.strategy} onChange={(v) => setDeployConfig({...deployConfig, strategy: v})} />
                  </div>
                  <div className="relative mb-6">
                    <textarea
                      className="w-full h-40 bg-slate-950/30 border border-slate-800 rounded-2xl p-4 text-slate-300 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none placeholder:text-slate-600 shadow-inner"
                      placeholder="Describe your strategy logic to Gemini..."
                      value={forgePrompt}
                      onChange={(e) => setForgePrompt(e.target.value)}
                    />
                    <div className="absolute bottom-4 right-4 text-[10px] text-slate-600 font-mono uppercase tracking-widest bg-slate-950/80 px-2 py-1 rounded-md backdrop-blur-sm">Gemini 3.0 Flash Engine</div>
                  </div>
                  <button onClick={handleRunBacktest} disabled={isAnalyzing} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/20 active:scale-[0.98]">
                    {isAnalyzing ? <Cpu className="animate-spin" size={20} /> : <Zap size={20} />}
                    <span>{isAnalyzing ? 'Processing Engine...' : 'Compile & Start Backtest'}</span>
                  </button>
                </Card>

                {backtestResult && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-in">
                    <MetricCard label="Net Profit" value={backtestResult.profit} icon={TrendingUp} color="text-emerald-400" />
                    <MetricCard label="Max Drawdown" value={backtestResult.drawdown} icon={TrendingDown} color="text-rose-400" />
                    <MetricCard label="Trades" value={backtestResult.trades} icon={History} color="text-slate-200" />
                    <MetricCard label="Sharpe" value={backtestResult.sharpe} icon={ShieldCheck} color="text-blue-400" />
                  </div>
                )}
              </div>
            )}

            {/* TERMINAL TAB */}
            {activeTab === 'terminal' && (
              <div className="space-y-4 animate-in fade-in duration-500">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center space-x-3 w-full md:w-auto">
                    <div className="relative group flex-1 md:flex-none">
                      <select value={selectedCoin} onChange={(e) => setSelectedCoin(e.target.value)} className="w-full md:w-auto bg-slate-900 border border-slate-800 rounded-xl pl-4 pr-10 py-2.5 text-sm font-bold appearance-none outline-none font-mono cursor-pointer shadow-inner text-slate-200">
                        {COINS.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <ChevronDown size={16} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
                    </div>
                    <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 overflow-x-auto">
                      {TIMEFRAMES.map(tf => (
                        <button key={tf} onClick={() => setSelectedTimeframe(tf)} className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all flex-shrink-0 ${selectedTimeframe === tf ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}>{tf}</button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center space-x-4 justify-between md:justify-end w-full md:w-auto">
                    <div className="flex items-center space-x-2 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-800">
                      <Activity size={14} className="text-emerald-500" />
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Live Stream</span>
                    </div>
                    <button className="p-2 text-slate-500 hover:text-white transition-colors"><Maximize2 size={18} /></button>
                  </div>
                </div>

                <div className="w-full rounded-2xl border border-slate-800 overflow-hidden p-4 min-h-[350px] md:min-h-[550px] relative bg-slate-900/50">
                  {/* Chart HUD */}
                  {activeOHLC && (
                    <div className="absolute top-6 left-6 z-10 font-mono text-[10px] space-y-1 backdrop-blur-md bg-slate-950/40 p-3 rounded-xl border border-white/5 pointer-events-none">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="text-sm font-black text-slate-100 tracking-tight">{selectedCoin}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 uppercase">{selectedTimeframe}</span>
                      </div>
                      <div className="flex space-x-4 text-slate-300">
                        <span>O <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.open.toFixed(2)}</span></span>
                        <span>H <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.high.toFixed(2)}</span></span>
                        <span>L <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.low.toFixed(2)}</span></span>
                        <span>C <span className={activeOHLC.close >= activeOHLC.open ? THEME.green : THEME.red}>{activeOHLC.close.toFixed(2)}</span></span>
                      </div>
                    </div>
                  )}
                  <div ref={chartContainerRef} className="w-full h-[300px] md:h-[500px]" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card title="Live Orderbook">
                    <div className="space-y-1 font-mono text-[11px]">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex justify-between text-rose-400 opacity-80"><span>{(42500 + i*5).toFixed(1)}</span><span>{(Math.random()).toFixed(3)}</span></div>
                      ))}
                      <div className="py-2 text-center text-white text-lg font-bold">42,500.0</div>
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex justify-between text-emerald-400 opacity-80"><span>{(42490 - i*5).toFixed(1)}</span><span>{(Math.random()).toFixed(3)}</span></div>
                      ))}
                    </div>
                  </Card>
                  <Card title="Recent Trades">
                    <div className="space-y-2 font-mono text-[11px] max-h-[200px] overflow-y-auto custom-scrollbar">
                      {[...Array(8)].map((_, i) => (
                        <div key={i} className="flex justify-between border-b border-slate-800/20 py-1">
                          <span className={i%2===0 ? 'text-emerald-400' : 'text-rose-400'}>{(42500 + Math.random()*10).toFixed(1)}</span>
                          <span className="text-slate-500">{(Math.random()*0.1).toFixed(4)}</span>
                          <span className="text-slate-600">14:20:{10+i}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {/* BOTS TAB */}
            {activeTab === 'bots' && (
              <div className="space-y-6 animate-in fade-in duration-500">
                <div className="flex justify-between items-center">
                  <div><h2 className="text-xl md:text-2xl font-black tracking-tight">Bot Command</h2><p className="text-xs text-slate-500">Real-time execution monitoring</p></div>
                  <button onClick={() => setIsDeployModalOpen(true)} className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 px-4 py-2 md:px-5 md:py-2.5 rounded-2xl text-xs md:text-sm font-bold shadow-lg shadow-blue-500/20 transition-all active:scale-95">
                    <Plus size={18} /><span>New Strategy Bot</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {activeBots.map(bot => (
                    <Card key={bot.id} title={bot.name} action={<MoreHorizontal size={18} className="text-slate-500 cursor-pointer" />}>
                      <div className="space-y-4">
                        <div className="flex justify-between items-end">
                          <div><span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Context</span><div className="text-lg font-black font-mono text-white">{bot.pair}</div></div>
                          <div className="text-right"><span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block">Performance</span><div className={`text-lg font-black font-mono ${bot.pnl.includes('+') ? 'text-emerald-400' : 'text-rose-400'}`}>{bot.pnl} <span className="text-xs opacity-60">({bot.roi})</span></div></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800"><div className="text-[10px] text-slate-500 font-bold uppercase">Exchange</div><div className="text-xs font-bold text-white truncate">{bot.exchange}</div></div>
                          <div className="p-3 rounded-xl bg-slate-950/40 border border-slate-800"><div className="text-[10px] text-slate-500 font-bold uppercase">Uptime</div><div className="text-xs font-bold text-white">42h 10m</div></div>
                        </div>
                        <div className="flex items-center space-x-3 pt-4 border-t border-slate-800/50">
                          <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${bot.type === 'Live' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-slate-800 text-slate-400'}`}>{bot.type}</div>
                          <div className="flex-1"></div>
                          <button className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition-all"><Pause size={18} className="text-slate-300" /></button>
                          <button className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition-all"><LineChart size={18} className="text-slate-300" /></button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* ANALYSIS TAB */}
            {activeTab === 'analysis' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in h-full">
                <div className="lg:col-span-1 space-y-6">
                  <Card title="Neural Sentiment" action={<BrainCircuit className="text-purple-400" size={20} />}>
                    <div className="space-y-6 text-sm text-slate-300 leading-relaxed">
                      <p className="text-lg font-medium text-slate-100">Global: <span className="text-emerald-400 font-black">Bullish</span></p>
                      <div className="grid grid-cols-1 gap-3">
                        <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex justify-between items-center"><span className="text-[10px] text-slate-500 font-bold uppercase">Fear & Greed</span><span className="text-lg font-black text-amber-400 font-mono">74</span></div>
                        <div className="p-4 rounded-2xl bg-slate-950/50 border border-slate-800 flex justify-between items-center"><span className="text-[10px] text-slate-500 font-bold uppercase">Liquidity Delta</span><span className="text-lg font-black text-blue-400 font-mono">+$24M</span></div>
                      </div>
                    </div>
                  </Card>
                </div>
                <div className="lg:col-span-2 h-[500px] md:h-[600px]">
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md h-full flex flex-col overflow-hidden">
                    <div className="p-5 border-b border-slate-800 flex justify-between items-center">
                      <h3 className="font-semibold text-slate-200">Titanium AI Oracle</h3>
                      <Sparkles className="text-blue-400" size={20} />
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-slate-950/30">
                      {chatMessages.map((msg, i) => (
                        <div key={i} className={`flex items-start space-x-3 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                          <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center border ${msg.role === 'user' ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-blue-600/10 border-blue-500/20 text-blue-400'}`}>
                            {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                          </div>
                          <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-300'}`}>
                            {msg.content}
                          </div>
                        </div>
                      ))}
                      <div ref={chatEndRef} />
                    </div>
                    <form onSubmit={handleChatSubmit} className="p-4 bg-slate-900/50 border-t border-slate-800">
                      <div className="relative group">
                        <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Ask about market trends..." className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-4 pr-12 py-4 text-sm outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/5 transition-all text-slate-200" />
                        <button type="submit" className="absolute right-2 top-2 w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-500 transition-all active:scale-95 shadow-lg"><Send size={18} /></button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* DEPLOY MODAL */}
      {isDeployModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setIsDeployModalOpen(false)}></div>
          <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-in max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-slate-900 z-10">
              <h3 className="text-lg font-bold text-white">Deploy New Bot</h3>
              <button onClick={() => setIsDeployModalOpen(false)} className="text-slate-500 hover:text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleDeployBot} className="p-6 md:p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SelectInput label="Exchange" options={EXCHANGES} value={deployConfig.exchange} onChange={v => setDeployConfig({...deployConfig, exchange: v})} />
                <div className="space-y-1.5"><label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Mode</label>
                  <div className="flex bg-slate-950 border border-slate-800 rounded-xl p-1">
                    {['Dry Run', 'Live'].map(mode => (
                      <button key={mode} type="button" onClick={() => setDeployConfig({...deployConfig, mode: mode})} className={`flex-1 py-1.5 text-[10px] font-bold rounded-lg transition-all ${deployConfig.mode === mode ? (mode === 'Live' ? 'bg-amber-600 text-white' : 'bg-blue-600 text-white') : 'text-slate-500'}`}>{mode}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SelectInput label="Asset" options={COINS} value={deployConfig.pair} onChange={v => setDeployConfig({...deployConfig, pair: v})} />
                <SelectInput label="Strategy" options={STRATEGIES} value={deployConfig.strategy} onChange={v => setDeployConfig({...deployConfig, strategy: v})} />
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl transition-all shadow-lg active:scale-[0.98] mt-4 tracking-widest">DEPLOY BOT</button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// --- SUB-COMPONENTS ---

function Card({ children, title, action }) {
  return (
    <div className="rounded-2xl border border-slate-800 p-5 bg-slate-900/50 backdrop-blur-md">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-slate-200">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function ExchangeBalance({ name, color, amount, width }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center space-x-1.5 mb-1"><div className={`w-1.5 h-1.5 rounded-full ${color}`}></div><span className="text-[9px] font-bold text-slate-500 uppercase">{name}</span></div>
      <div className="text-xs md:text-sm font-black font-mono text-slate-200">{amount}</div>
      <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden"><div className={`h-full ${color}`} style={{ width }}></div></div>
    </div>
  );
}

function ActionButton({ icon, label, color, onClick }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center justify-center p-3 rounded-xl bg-${color}-600/10 border border-${color}-500/20 text-${color}-400 hover:bg-${color}-600 hover:text-white transition-all group`}>
      {React.createElement(icon, { size: 24, className: "mb-2 group-hover:scale-110 transition-transform" })}
      <span className="text-[10px] font-bold uppercase tracking-tight">{label}</span>
    </button>
  );
}

function TickerList({ title, type, tickers }) {
  const filtered = tickers.filter(t => type === 'gainers' ? t.changeVal > 0 : t.changeVal < 0).slice(0, 5);
  return (
    <Card title={title} action={type === 'gainers' ? <TrendingUp size={16} className="text-emerald-500" /> : <TrendingDown size={16} className="text-rose-500" />}>
      <div className="space-y-2">
        {filtered.map(t => (
          <div key={t.symbol} className="flex items-center justify-between p-3 hover:bg-slate-800/40 rounded-xl transition-all border border-transparent hover:border-slate-800 cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${type === 'gainers' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                {type === 'gainers' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              </div>
              <div>
                <div className="font-bold text-sm tracking-tight font-mono text-white">{t.symbol}</div>
                <div className="text-[10px] text-slate-500 uppercase">{t.exchange}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-sm text-slate-200">${t.price}</div>
              <div className={`text-xs font-bold ${type === 'gainers' ? 'text-emerald-400' : 'text-rose-400'}`}>{t.change}%</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SelectInput({ label, icon, options, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center ml-1">
        {icon && React.createElement(icon, { size: 10, className: "mr-1" })} {label}
      </label>
      <div className="relative">
        <select value={value} onChange={e => onChange(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold appearance-none outline-none cursor-pointer text-slate-200">
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown size={14} className="absolute right-3 top-2.5 text-slate-500 pointer-events-none" />
      </div>
    </div>
  );
}

function NumberInput({ label, icon, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center ml-1">
        {icon && React.createElement(icon, { size: 10, className: "mr-1" })} {label}
      </label>
      <input type="number" value={value} onChange={e => onChange(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold font-mono outline-none text-slate-200" />
    </div>
  );
}

function MetricCard({ label, value, icon, color }) {
  return (
    <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 flex flex-col items-center text-center">
      {React.createElement(icon, { size: 32, className: `mb-3 ${color} opacity-80` })}
      <div className="text-[10px] text-slate-500 font-bold uppercase">{label}</div>
      <div className={`text-xl font-black font-mono ${color}`}>{value}</div>
    </div>
  );
}
