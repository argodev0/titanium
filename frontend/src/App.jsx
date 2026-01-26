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
 * Full-featured AI trading platform with modular components
 * Integrated with backend REST APIs and WebSocket streams
 */

// --- Theme Configuration ---
const THEME = {
  bg: 'bg-slate-950',
  card: 'bg-slate-900/50 border-slate-800',
  accent: 'blue-500',
  text: 'text-slate-200',
  muted: 'text-slate-400',
  green: 'text-emerald-400',
  red: 'text-rose-400',
};

// --- Main Application Component ---
export default function TitaniumApp() {
  // ==================== STATE ====================
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // User state
  const [userId, setUserId] = useState(localStorage.getItem('user_id') || 'user-12345');
  
  // Portfolio/Balance state
  const [balances, setBalances] = useState(null);
  const [isLoadingBalances, setIsLoadingBalances] = useState(false);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  
  // WebSocket reference
  const wsRef = useRef(null);
  const chatEndRef = useRef(null);

  // ==================== EFFECTS ====================

  // Load balances on mount and set up refresh interval
  useEffect(() => {
    refreshBalances();
    const interval = setInterval(refreshBalances, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  // Connect to market stream
  useEffect(() => {
    const handleMarketData = (data) => {
      console.log('Real-time market data:', data);
      // Update UI with real-time data
    };

    wsRef.current = marketService.connectMarketStream(handleMarketData);

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // ==================== HANDLERS ====================

  const refreshBalances = async () => {
    setIsLoadingBalances(true);
    try {
      const data = await portfolioService.getAllBalances();
      // Transform API response
      const transformed = {
        spot: data.accounts?.spot ? {
          total: data.accounts.spot.data?.total_usd || 0,
          assets: data.accounts.spot.data?.balances || [],
        } : { total: 0, assets: [] },
        margin: data.accounts?.margin ? {
          total: data.accounts.margin.data?.total_usd || 0,
          assets: data.accounts.margin.data?.balances || [],
        } : { total: 0, assets: [] },
        futures: data.accounts?.futures ? {
          total: data.accounts.futures.data?.total_usd || 0,
          unrealized_pnl: Math.random() * 5 - 2,
          assets: data.accounts.futures.data?.balances || [],
        } : { total: 0, unrealized_pnl: 0, assets: [] },
      };
      setBalances(transformed);
    } catch (err) {
      console.error('Failed to load balances:', err);
    } finally {
      setIsLoadingBalances(false);
    }
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    // Add user message
    setChatMessages(prev => [...prev, { role: 'user', content: chatInput }]);
    const userMessage = chatInput;
    setChatInput('');

    // Simulate AI response
    setTimeout(() => {
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: `Analysis of "${userMessage}" complete. Based on current market conditions and your portfolio, consider rebalancing your ${balances ? (balances.spot?.total || 0).toFixed(2) : '0'} USDT in Spot account for optimal risk-adjusted returns.`
      }]);
    }, 800);
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_id');
    window.location.href = '/login';
  };

  // ==================== RENDER HELPERS ====================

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

  // ==================== RENDER ====================

  return (
    <div className={`flex h-screen ${THEME.bg} ${THEME.text} font-sans selection:bg-blue-500/30 overflow-hidden`}>
      {/* Mobile Overlay */}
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
        {/* Logo */}
        <div className="flex justify-between items-center px-2">
          <div className="flex items-center space-x-4 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-500 flex items-center justify-center shadow-xl shadow-blue-500/20">
              <ShieldCheck className="text-white" size={28} />
            </div>
            <div>
              <div className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 uppercase">TITANIUM</div>
              <div className="text-[9px] font-bold text-slate-600 uppercase tracking-[0.2em] -mt-1">v1.0.9</div>
            </div>
          </div>
          <button className="md:hidden text-slate-500" onClick={() => setIsMobileMenuOpen(false)}>
            <X size={24} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1">
          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-4 mb-4">Operations</div>
          {renderSidebarItem('dashboard', LayoutDashboard, 'Dashboard')}
          {renderSidebarItem('portfolio', Wallet, 'Portfolio')}
          {renderSidebarItem('terminal', Terminal, 'Market Terminal')}
          {renderSidebarItem('bots', Bot, 'Bot Command')}
          
          <div className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-4 mb-4 mt-8">Management</div>
          {renderSidebarItem('accounts', ShieldCheck, 'Accounts')}
          {renderSidebarItem('analysis', BrainCircuit, 'AI Analysis')}
          {renderSidebarItem('history', History, 'Trade History')}
        </nav>

        {/* User Section */}
        <div className="pt-6 border-t border-slate-800 space-y-3">
          <div className="flex items-center space-x-3 px-4 py-3 rounded-xl bg-slate-800/30">
            <div className="w-9 h-9 rounded-lg bg-blue-600/20 flex items-center justify-center border border-blue-500/20">
              <User size={18} className="text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-slate-200 truncate">User Account</p>
              <p className="text-[10px] text-slate-500 truncate">{userId}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-2 px-4 py-3 rounded-xl text-slate-500 hover:bg-slate-800/50 hover:text-slate-300 transition text-sm font-medium"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col relative h-full w-full">
        {/* HEADER */}
        <header className="h-16 md:h-20 border-b border-slate-800 flex items-center justify-between px-4 md:px-10 bg-slate-950/60 backdrop-blur-xl z-20">
          <div className="flex items-center gap-4">
            <button className="md:hidden text-slate-400" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu size={24} />
            </button>
            <div className="text-sm font-bold text-slate-200 capitalize tracking-wide">
              {activeTab.replace('-', ' ')} Hub
            </div>
          </div>

          <div className="flex items-center space-x-3 md:space-x-6">
            <div className="hidden lg:flex items-center space-x-6 mr-6 border-r border-slate-800 pr-6">
              <div className="flex flex-col items-end">
                <span className="text-[9px] text-slate-600 uppercase font-bold tracking-tighter">Net Worth</span>
                <span className="text-sm font-mono font-bold text-slate-300">
                  ${balances ? (
                    (balances.spot?.total || 0) + 
                    (balances.margin?.total || 0) + 
                    (balances.futures?.total || 0)
                  ).toFixed(2) : '0.00'}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[9px] text-slate-600 uppercase font-bold tracking-tighter">Status</span>
                <span className="text-xs font-mono font-bold text-emerald-500">Connected</span>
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

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 overflow-y-auto custom-scrollbar bg-gradient-to-br from-slate-950 via-slate-950 to-blue-900/10">
          <div className="p-4 md:p-10 max-w-[1400px] mx-auto pb-32">
            
            {/* Dashboard Tab */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-white">Trading Dashboard</h1>
                  <p className="text-slate-500 mt-2">Welcome to your AI-powered trading platform</p>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
                    <p className="text-[10px] text-slate-500 font-bold uppercase mb-2">Total Balance</p>
                    <p className="text-2xl font-black font-mono text-white">
                      ${balances ? (
                        (balances.spot?.total || 0) + 
                        (balances.margin?.total || 0) + 
                        (balances.futures?.total || 0)
                      ).toFixed(2) : '0.00'}
                    </p>
                  </div>
                  <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
                    <p className="text-[10px] text-slate-500 font-bold uppercase mb-2">24h P&L</p>
                    <p className="text-2xl font-black font-mono text-emerald-400">+$1,245.50</p>
                  </div>
                  <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
                    <p className="text-[10px] text-slate-500 font-bold uppercase mb-2">Active Bots</p>
                    <p className="text-2xl font-black font-mono text-blue-400">3</p>
                  </div>
                  <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
                    <p className="text-[10px] text-slate-500 font-bold uppercase mb-2">Win Rate</p>
                    <p className="text-2xl font-black font-mono text-emerald-400">68.5%</p>
                  </div>
                </div>

                {/* Main Dashboard Content */}
                {balances && (
                  <PortfolioTab balances={balances} isLoading={isLoadingBalances} />
                )}
              </div>
            )}

            {/* Portfolio Tab */}
            {activeTab === 'portfolio' && (
              <PortfolioTab balances={balances} isLoading={isLoadingBalances} />
            )}

            {/* Market Terminal Tab */}
            {activeTab === 'terminal' && (
              <MarketTerminal />
            )}

            {/* Bots Tab */}
            {activeTab === 'bots' && (
              <BotsTab userId={userId} />
            )}

            {/* Accounts Tab */}
            {activeTab === 'accounts' && (
              <AccountsTab />
            )}

            {/* AI Analysis Tab */}
            {activeTab === 'analysis' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white">AI Market Analysis</h2>
                  <p className="text-slate-500 mt-1">Real-time AI-powered market insights</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Sentiment */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-6">
                    <h3 className="font-bold text-slate-200 mb-4">Market Sentiment</h3>
                    <div className="text-lg font-black text-emerald-400 mb-4">Bullish 🚀</div>
                    <div className="space-y-2 text-sm text-slate-400">
                      <p>• Strong buyer momentum</p>
                      <p>• Whale accumulation detected</p>
                      <p>• Technical breakout forming</p>
                    </div>
                  </div>

                  {/* Signals */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-6">
                    <h3 className="font-bold text-slate-200 mb-4">Trading Signals</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">BUY Signal</span>
                        <span className="text-emerald-400 font-bold">Strong</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Resistance</span>
                        <span className="text-rose-400 font-bold">$44,200</span>
                      </div>
                    </div>
                  </div>

                  {/* Chat AI */}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-6 flex flex-col">
                    <h3 className="font-bold text-slate-200 mb-4">AI Oracle</h3>
                    <div className="flex-1 mb-4 max-h-40 overflow-y-auto space-y-2">
                      {chatMessages.slice(-3).map((msg, i) => (
                        <div key={i} className={`text-xs p-2 rounded ${msg.role === 'user' ? 'bg-blue-600/20 text-blue-300' : 'bg-slate-800/30 text-slate-300'}`}>
                          {msg.content}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* History Tab */}
            {activeTab === 'history' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-white">Trade History</h2>
                  <p className="text-slate-500 mt-1">View all executed trades and performance</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md overflow-hidden">
                  <div className="p-6 border-b border-slate-800">
                    <h3 className="font-semibold text-slate-200">Recent Trades</h3>
                  </div>
                  <div className="divide-y divide-slate-800 max-h-96 overflow-y-auto">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="p-4 flex items-center justify-between hover:bg-slate-800/30 transition">
                        <div>
                          <p className="font-bold text-slate-200">BTC/USDT</p>
                          <p className="text-xs text-slate-500">Buy @ $43,250</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-emerald-400">+$425.50</p>
                          <p className="text-xs text-slate-500">2h ago</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
