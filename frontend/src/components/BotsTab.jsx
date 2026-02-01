import React, { useState, useEffect } from 'react';
import {
  Bot, Plus, Play, Pause, StopCircle, Trash2, Settings,
  TrendingUp, TrendingDown, Clock, BarChart3, Activity,
  AlertCircle, CheckCircle, Edit2, X, Save
} from 'lucide-react';
import { botService, strategyService } from '../services/api';

/**
 * Bot Management Component
 * Create, manage, and monitor AI trading bots
 */

export const BotCard = ({
  bot,
  onStart,
  onStop,
  onEdit,
  onDelete,
  onViewMetrics,
  isLoading = false,
}) => {
  const isRunning = bot.status === 'running';
  const isPaused = bot.status === 'paused';

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md overflow-hidden hover:border-slate-700 transition">
      {/* Header */}
      <div className="p-5 border-b border-slate-800 flex items-start justify-between">
        <div>
          <h3 className="font-bold text-slate-200 text-lg">{bot.name}</h3>
          <p className="text-xs text-slate-500 mt-1">{bot.symbol} • {bot.strategy}</p>
        </div>
        <div
          className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
            isRunning
              ? 'bg-emerald-600/10 text-emerald-400 border-emerald-500/20'
              : isPaused
              ? 'bg-amber-600/10 text-amber-400 border-amber-500/20'
              : 'bg-slate-700/30 text-slate-400 border-slate-600/20'
          }`}
        >
          {bot.status}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="p-5 grid grid-cols-2 gap-4 border-b border-slate-800">
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            Total P&L
          </p>
          <p className={`font-bold text-lg font-mono ${bot.total_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {bot.total_pnl >= 0 ? '+' : ''}{bot.total_pnl.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            ROI
          </p>
          <p className={`font-bold text-lg font-mono ${bot.roi >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {bot.roi >= 0 ? '+' : ''}{bot.roi.toFixed(2)}%
          </p>
        </div>
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            Trades
          </p>
          <p className="font-bold text-lg font-mono text-slate-200">{bot.total_trades}</p>
        </div>
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            Win Rate
          </p>
          <p className="font-bold text-lg font-mono text-slate-200">{(bot.win_rate || 0).toFixed(1)}%</p>
        </div>
      </div>

      {/* Details */}
      <div className="p-5 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-2 rounded-lg bg-slate-800/20 border border-slate-700/30">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">Exchange</p>
            <p className="text-xs font-semibold text-slate-200 mt-1">{bot.exchange || 'Binance'}</p>
          </div>
          <div className="p-2 rounded-lg bg-slate-800/20 border border-slate-700/30">
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">Uptime</p>
            <p className="text-xs font-semibold text-slate-200 mt-1">{bot.uptime || '0h'}</p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/30 border border-slate-800 text-[11px] space-y-1 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Order Size:</span>
            <span className="text-slate-200">{bot.order_size} USDT</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Max Allocation:</span>
            <span className="text-slate-200">{(bot.max_allocation * 100).toFixed(1)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Drawdown:</span>
            <span className="text-slate-200">{bot.drawdown.toFixed(2)}%</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-5 border-t border-slate-800 flex items-center space-x-2">
        {isRunning ? (
          <button
            onClick={() => onStop(bot.id)}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-lg bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white font-bold text-sm transition disabled:opacity-50"
          >
            <StopCircle size={16} />
            <span>Stop</span>
          </button>
        ) : (
          <button
            onClick={() => onStart(bot.id)}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-lg bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white font-bold text-sm transition disabled:opacity-50"
          >
            <Play size={16} />
            <span>Start</span>
          </button>
        )}
        <button
          onClick={() => onViewMetrics(bot.id)}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition"
          title="View Metrics"
        >
          <BarChart3 size={16} />
        </button>
        <button
          onClick={() => onEdit(bot.id)}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition"
          title="Edit Bot"
        >
          <Edit2 size={16} />
        </button>
        <button
          onClick={() => onDelete(bot.id)}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-700 text-slate-200 hover:text-rose-400 font-bold text-sm transition"
          title="Delete Bot"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

export const CreateBotModal = ({ isOpen, onClose, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    name: '',
    symbol: 'BTCUSDT',
    strategy: 'RSI Mean Reversion',
    exchange: 'Binance Futures',
    order_size: 100,
    leverage: 10,
    max_allocation: 0.1,
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center border border-blue-500/20">
              <Bot size={20} className="text-blue-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Create New Bot</h2>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition">
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
          {/* Name */}
          <div>
            <label className="block text-sm font-bold text-slate-200 mb-2">Bot Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., BTC Scalper v1"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              required
            />
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Symbol */}
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Trading Pair</label>
              <select
                value={formData.symbol}
                onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              >
                <option>BTCUSDT</option>
                <option>ETHUSDT</option>
                <option>SOLUSDT</option>
                <option>AVAXUSDT</option>
                <option>LINKUSDT</option>
              </select>
            </div>

            {/* Strategy */}
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Strategy</label>
              <select
                value={formData.strategy}
                onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              >
                <option>RSI Mean Reversion</option>
                <option>MACD Scalper</option>
                <option>Bollinger Breakout</option>
                <option>Whale Shadow Tracker</option>
              </select>
            </div>

            {/* Exchange */}
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Exchange</label>
              <select
                value={formData.exchange}
                onChange={(e) => setFormData({ ...formData, exchange: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              >
                <option>Binance Futures</option>
                <option>Hyperliquid Perps</option>
              </select>
            </div>

            {/* Order Size */}
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Order Size (USDT)</label>
              <input
                type="number"
                value={formData.order_size}
                onChange={(e) => setFormData({ ...formData, order_size: parseFloat(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                min="10"
              />
            </div>

            {/* Leverage */}
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Leverage</label>
              <select
                value={formData.leverage}
                onChange={(e) => setFormData({ ...formData, leverage: parseFloat(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
              >
                {[1, 2, 5, 10, 20].map((l) => (
                  <option key={l} value={l}>
                    {l}x
                  </option>
                ))}
              </select>
            </div>

            {/* Max Allocation */}
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Max Allocation (%)</label>
              <input
                type="number"
                value={formData.max_allocation * 100}
                onChange={(e) => setFormData({ ...formData, max_allocation: parseFloat(e.target.value) / 100 })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition"
                min="0.1"
                max="50"
                step="0.1"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold py-4 rounded-2xl transition flex items-center justify-center space-x-2"
          >
            <Plus size={20} />
            <span>Create Bot</span>
          </button>
        </form>
      </div>
    </div>
  );
};

/**
 * Bot Management Dashboard
 */
export default function BotsTab({ userId }) {
  const [bots, setBots] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Load bots on mount
  useEffect(() => {
    loadBots();
    // Refresh bots every 10 seconds
    const interval = setInterval(loadBots, 10000);
    return () => clearInterval(interval);
  }, [userId]);

  const loadBots = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await botService.getUserBots(userId);
      setBots(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load bots:', err);
      setError('Failed to load bots. Please try again.');
      setBots([]); // Show empty state on error
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateBot = async (formData) => {
    setError(null);
    setSuccessMessage(null);
    try {
      const newBot = await botService.createBot(userId, formData);
      setBots([newBot, ...bots]);
      setIsCreateModalOpen(false);
      setSuccessMessage(`Bot "${formData.name}" created successfully!`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Failed to create bot:', err);
      setError(`Failed to create bot: ${err.message}`);
    }
  };

  const handleStartBot = async (botId) => {
    setError(null);
    try {
      await botService.startBot(botId);
      setBots(bots.map(b => b.id === botId ? { ...b, status: 'running' } : b));
      setSuccessMessage('Bot started successfully!');
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) {
      console.error('Failed to start bot:', err);
      setError(`Failed to start bot: ${err.message}`);
    }
  };

  const handleStopBot = async (botId) => {
    setError(null);
    try {
      await botService.stopBot(botId);
      setBots(bots.map(b => b.id === botId ? { ...b, status: 'stopped' } : b));
      setSuccessMessage('Bot stopped successfully!');
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) {
      console.error('Failed to stop bot:', err);
      setError(`Failed to stop bot: ${err.message}`);
    }
  };

  const handleDeleteBot = async (botId) => {
    if (!window.confirm('Are you sure you want to delete this bot? This action cannot be undone.')) {
      return;
    }
    
    setError(null);
    try {
      setBots(bots.filter((b) => b.id !== botId));
      setSuccessMessage('Bot deleted successfully!');
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) {
      console.error('Failed to delete bot:', err);
      setError(`Failed to delete bot: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white">Bot Command Center</h2>
          <p className="text-sm text-slate-500 mt-1">Create and manage your trading bots • Active: {bots.filter(b => b.status === 'running').length}</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 transition text-white font-bold text-sm"
        >
          <Plus size={18} />
          <span>New Bot</span>
        </button>
      </div>

      {/* Success Alert */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-600/5 border border-emerald-500/20 flex items-start space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <CheckCircle size={18} className="text-emerald-400 mt-0.5" />
          <div>
            <p className="font-semibold text-emerald-400">Success</p>
            <p className="text-sm text-emerald-300/80">{successMessage}</p>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-600/5 border border-rose-500/20 flex items-start space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle size={18} className="text-rose-400 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-400">Error</p>
            <p className="text-sm text-rose-300/80">{error}</p>
          </div>
        </div>
      )}

      {/* Bots Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-96 bg-slate-900/50 rounded-2xl border border-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : bots.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {bots.map((bot) => (
            <BotCard
              key={bot.id}
              bot={bot}
              onStart={handleStartBot}
              onStop={handleStopBot}
              onEdit={() => {}}
              onDelete={handleDeleteBot}
              onViewMetrics={() => {}}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-12 text-center">
          <Bot size={48} className="mx-auto text-slate-500 mb-4 opacity-50" />
          <h3 className="text-lg font-bold text-slate-300 mb-2">No bots yet</h3>
          <p className="text-slate-500 mb-6">Create your first trading bot to get started with automated trading</p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 transition text-white font-bold"
          >
            <Plus size={20} />
            <span>Create First Bot</span>
          </button>
        </div>
      )}

      {/* Create Modal */}
      <CreateBotModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateBot}
        isLoading={isLoading}
      />
    </div>
  );
}
