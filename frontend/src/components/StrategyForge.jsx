import React, { useState, useEffect } from 'react';
import {
  Sparkles, Plus, Edit2, Trash2, Play, Pause, Save, X,
  TrendingUp, TrendingDown, BarChart3, AlertCircle, CheckCircle,
  Code, Settings, Zap, Target, Shield, Clock, DollarSign
} from 'lucide-react';
import { strategyService } from '../services/api';

/**
 * Strategy Template Card Component
 */
export const StrategyTemplate = ({ template, onSelect }) => {
  return (
    <div
      onClick={() => onSelect(template)}
      className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md hover:border-blue-500/50 transition cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center border border-blue-500/20 group-hover:bg-blue-600/20 transition">
            {template.icon}
          </div>
          <div>
            <h3 className="font-bold text-slate-200">{template.name}</h3>
            <p className="text-xs text-slate-500">Preset template</p>
          </div>
        </div>
        <span className="px-2 py-1 rounded-lg bg-emerald-600/10 text-emerald-400 text-[10px] font-bold">
          {template.type}
        </span>
      </div>
      <p className="text-sm text-slate-400 mb-4">{template.description}</p>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2 rounded bg-slate-800/20 border border-slate-700/30">
          <p className="text-slate-500">Win Rate</p>
          <p className="text-slate-200 font-bold">{template.winRate}%</p>
        </div>
        <div className="p-2 rounded bg-slate-800/20 border border-slate-700/30">
          <p className="text-slate-500">ROI</p>
          <p className="text-emerald-400 font-bold">+{template.roi}%</p>
        </div>
      </div>
    </div>
  );
};

/**
 * Strategy Parameter Editor Component
 */
export const StrategyEditor = ({ strategy, onSave, onCancel, isLoading }) => {
  const [formData, setFormData] = useState({
    name: strategy?.name || '',
    description: strategy?.description || '',
    type: strategy?.type || 'mean-reversion',
    ...strategy?.parameters || {}
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onCancel}></div>
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/10 flex items-center justify-center border border-purple-500/20">
              <Code size={20} className="text-purple-400" />
            </div>
            <h2 className="text-xl font-bold text-white">
              {strategy ? 'Edit Strategy' : 'Create New Strategy'}
            </h2>
          </div>
          <button onClick={onCancel} className="text-slate-500 hover:text-white transition">
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Name and Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Strategy Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., RSI Mean Reversion v2"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-200 mb-2">Strategy Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
              >
                <option value="mean-reversion">Mean Reversion</option>
                <option value="momentum">Momentum</option>
                <option value="trend-following">Trend Following</option>
                <option value="breakout">Breakout</option>
                <option value="arbitrage">Arbitrage</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-slate-200 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe your strategy..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 placeholder:text-slate-600 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition resize-none h-24"
            />
          </div>

          {/* Parameters Grid */}
          <div>
            <h3 className="font-bold text-slate-200 mb-4 flex items-center space-x-2">
              <Settings size={18} />
              <span>Strategy Parameters</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-2">RSI Period</label>
                <input
                  type="number"
                  value={formData.rsi_period || 14}
                  onChange={(e) => setFormData({ ...formData, rsi_period: parseInt(e.target.value) })}
                  min="5"
                  max="50"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-2">RSI Oversold Level</label>
                <input
                  type="number"
                  value={formData.rsi_oversold || 30}
                  onChange={(e) => setFormData({ ...formData, rsi_oversold: parseInt(e.target.value) })}
                  min="10"
                  max="50"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-2">Take Profit %</label>
                <input
                  type="number"
                  value={formData.take_profit || 2}
                  onChange={(e) => setFormData({ ...formData, take_profit: parseFloat(e.target.value) })}
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-2">Stop Loss %</label>
                <input
                  type="number"
                  value={formData.stop_loss || 1}
                  onChange={(e) => setFormData({ ...formData, stop_loss: parseFloat(e.target.value) })}
                  step="0.1"
                  min="0.1"
                  max="10"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                />
              </div>
            </div>
          </div>

          {/* Risk Settings */}
          <div>
            <h3 className="font-bold text-slate-200 mb-4 flex items-center space-x-2">
              <Shield size={18} />
              <span>Risk Management</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-2">Max Position Size (%)</label>
                <input
                  type="number"
                  value={formData.max_position || 5}
                  onChange={(e) => setFormData({ ...formData, max_position: parseFloat(e.target.value) })}
                  step="0.1"
                  min="0.1"
                  max="50"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-2">Daily Loss Limit (%)</label>
                <input
                  type="number"
                  value={formData.daily_loss_limit || 10}
                  onChange={(e) => setFormData({ ...formData, daily_loss_limit: parseFloat(e.target.value) })}
                  step="0.1"
                  min="1"
                  max="50"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition flex items-center justify-center space-x-2"
            >
              <Save size={20} />
              <span>{strategy ? 'Update Strategy' : 'Create Strategy'}</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * Strategy Card Component
 */
export const StrategyCard = ({ strategy, onEdit, onDelete, onTest, onActivate }) => {
  const isActive = strategy.status === 'active';

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md overflow-hidden hover:border-slate-700 transition">
      {/* Header */}
      <div className="p-5 border-b border-slate-800 flex items-start justify-between">
        <div>
          <h3 className="font-bold text-slate-200 text-lg">{strategy.name}</h3>
          <p className="text-xs text-slate-500 mt-1">{strategy.type} • {strategy.description}</p>
        </div>
        <div
          className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${
            isActive
              ? 'bg-emerald-600/10 text-emerald-400 border-emerald-500/20'
              : 'bg-slate-700/30 text-slate-400 border-slate-600/20'
          }`}
        >
          {isActive ? 'Active' : 'Inactive'}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="p-5 grid grid-cols-3 gap-4 border-b border-slate-800">
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            Win Rate
          </p>
          <p className="font-bold text-lg text-emerald-400">{strategy.win_rate || 65}%</p>
        </div>
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            ROI
          </p>
          <p className="font-bold text-lg text-emerald-400">+{strategy.roi || 24.5}%</p>
        </div>
        <div>
          <p className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter mb-1">
            Sharpe
          </p>
          <p className="font-bold text-lg text-blue-400">{strategy.sharpe_ratio || 2.1}</p>
        </div>
      </div>

      {/* Details */}
      <div className="p-5 space-y-3">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center space-x-2 text-slate-400">
            <BarChart3 size={16} />
            <span>{strategy.trades_count || 156} trades</span>
          </div>
          <div className="flex items-center space-x-2 text-slate-400">
            <Clock size={16} />
            <span>{strategy.timeframe || '1H'}</span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-950/30 border border-slate-800 text-[11px] space-y-1 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">TP:</span>
            <span className="text-slate-200">{strategy.take_profit || 2}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">SL:</span>
            <span className="text-slate-200">{strategy.stop_loss || 1}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Max Risk:</span>
            <span className="text-slate-200">{strategy.max_position || 5}%</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-5 border-t border-slate-800 flex items-center gap-2">
        <button
          onClick={() => onActivate(strategy.id)}
          className={`flex-1 flex items-center justify-center space-x-2 px-3 py-2 rounded-lg font-bold text-sm transition ${
            isActive
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              : 'bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 border border-emerald-500/20'
          }`}
        >
          {isActive ? <Pause size={16} /> : <Play size={16} />}
          <span>{isActive ? 'Pause' : 'Activate'}</span>
        </button>
        <button
          onClick={() => onTest(strategy.id)}
          className="px-3 py-2 rounded-lg bg-blue-600/10 hover:bg-blue-600 text-blue-400 border border-blue-500/20 font-bold text-sm transition"
          title="Backtest"
        >
          <BarChart3 size={16} />
        </button>
        <button
          onClick={() => onEdit(strategy.id)}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition"
          title="Edit"
        >
          <Edit2 size={16} />
        </button>
        <button
          onClick={() => onDelete(strategy.id)}
          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-700 text-slate-200 hover:text-rose-400 font-bold text-sm transition"
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

/**
 * Backtest Results Component
 */
export const BacktestResults = ({ results, onClose }) => {
  if (!results) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
          <h2 className="text-xl font-bold text-white">Backtest Results</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-800/20 border border-slate-700/30">
              <p className="text-xs text-slate-500 font-bold mb-1">Total Return</p>
              <p className="text-2xl font-black text-emerald-400">{results.total_return}%</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/20 border border-slate-700/30">
              <p className="text-xs text-slate-500 font-bold mb-1">Win Rate</p>
              <p className="text-2xl font-black text-emerald-400">{results.win_rate}%</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/20 border border-slate-700/30">
              <p className="text-xs text-slate-500 font-bold mb-1">Sharpe Ratio</p>
              <p className="text-2xl font-black text-blue-400">{results.sharpe_ratio}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-800/20 border border-slate-700/30">
              <p className="text-xs text-slate-500 font-bold mb-1">Max Drawdown</p>
              <p className="text-2xl font-black text-rose-400">{results.max_drawdown}%</p>
            </div>
          </div>

          {/* Detailed Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-800 space-y-2">
              <h3 className="font-bold text-slate-200">Trade Statistics</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Trades:</span>
                  <span className="text-slate-200 font-bold">{results.total_trades}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Winning Trades:</span>
                  <span className="text-emerald-400 font-bold">{results.winning_trades}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Losing Trades:</span>
                  <span className="text-rose-400 font-bold">{results.losing_trades}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Win:</span>
                  <span className="text-slate-200 font-bold">${results.avg_win}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-800 space-y-2">
              <h3 className="font-bold text-slate-200">Risk Metrics</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Avg Loss:</span>
                  <span className="text-slate-200 font-bold">${results.avg_loss}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Profit Factor:</span>
                  <span className="text-slate-200 font-bold">{results.profit_factor}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Recovery Factor:</span>
                  <span className="text-slate-200 font-bold">{results.recovery_factor}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Consecutive Losses:</span>
                  <span className="text-slate-200 font-bold">{results.consecutive_losses}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl transition"
          >
            Close Results
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Strategy Forge - Full Component
 */
export default function StrategyForge({ userId }) {
  const [strategies, setStrategies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState(null);
  const [backtestResults, setBacktestResults] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Template strategies
  const templates = [
    {
      id: 'rsi-mr',
      name: 'RSI Mean Reversion',
      description: 'Buy oversold, sell overbought',
      type: 'Mean Reversion',
      icon: <TrendingDown size={20} className="text-blue-400" />,
      winRate: 65,
      roi: 24.5
    },
    {
      id: 'macd-cs',
      name: 'MACD Crossover Signal',
      description: 'Trade on MACD line crossover',
      type: 'Momentum',
      icon: <TrendingUp size={20} className="text-emerald-400" />,
      winRate: 58,
      roi: 18.3
    },
    {
      id: 'bb-breakout',
      name: 'Bollinger Band Breakout',
      description: 'Break above/below bands',
      type: 'Breakout',
      icon: <Zap size={20} className="text-yellow-400" />,
      winRate: 52,
      roi: 15.8
    },
    {
      id: 'trend-follow',
      name: 'Trend Following',
      description: 'Follow moving average crossover',
      type: 'Trend Following',
      icon: <BarChart3 size={20} className="text-purple-400" />,
      winRate: 48,
      roi: 22.1
    }
  ];

  // Load strategies on mount
  useEffect(() => {
    loadStrategies();
  }, [userId]);

  const loadStrategies = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await strategyService.getUserStrategies(userId);
      setStrategies(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load strategies:', err);
      setError('Failed to load strategies. Please try again.');
      setStrategies([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateFromTemplate = (template) => {
    setEditingStrategy({ ...template, type: template.type.toLowerCase() });
    setShowEditor(true);
  };

  const handleSaveStrategy = async (formData) => {
    setError(null);
    try {
      if (editingStrategy?.id && !editingStrategy?.id?.startsWith('rsi')) {
        // Update existing
        await strategyService.updateStrategy(editingStrategy.id, formData);
        setStrategies(strategies.map(s => s.id === editingStrategy.id ? { ...s, ...formData } : s));
        setSuccessMessage('Strategy updated successfully!');
      } else {
        // Create new
        const newStrategy = await strategyService.createStrategy(userId, formData);
        setStrategies([newStrategy, ...strategies]);
        setSuccessMessage('Strategy created successfully!');
      }
      setShowEditor(false);
      setEditingStrategy(null);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(`Failed to save strategy: ${err.message}`);
    }
  };

  const handleEditStrategy = (strategyId) => {
    const strategy = strategies.find(s => s.id === strategyId);
    setEditingStrategy(strategy);
    setShowEditor(true);
  };

  const handleDeleteStrategy = async (strategyId) => {
    if (!window.confirm('Are you sure you want to delete this strategy?')) return;

    try {
      await strategyService.deleteStrategy(strategyId);
      setStrategies(strategies.filter(s => s.id !== strategyId));
      setSuccessMessage('Strategy deleted successfully!');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(`Failed to delete strategy: ${err.message}`);
    }
  };

  const handleBacktest = async (strategyId) => {
    setError(null);
    try {
      const strategy = strategies.find(s => s.id === strategyId);
      const results = await strategyService.runBacktest({
        strategy_id: strategyId,
        timeframe: '1d',
        start_date: '2024-01-01',
        end_date: '2024-12-31'
      });
      setBacktestResults(results);
    } catch (err) {
      setError(`Backtest failed: ${err.message}`);
    }
  };

  const handleActivateStrategy = async (strategyId) => {
    try {
      const strategy = strategies.find(s => s.id === strategyId);
      const newStatus = strategy.status === 'active' ? 'inactive' : 'active';
      await strategyService.updateStrategy(strategyId, { status: newStatus });
      setStrategies(strategies.map(s => 
        s.id === strategyId ? { ...s, status: newStatus } : s
      ));
      setSuccessMessage(`Strategy ${newStatus === 'active' ? 'activated' : 'paused'}!`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      setError(`Failed to update strategy: ${err.message}`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white flex items-center space-x-2">
            <Sparkles size={28} className="text-purple-400" />
            <span>Strategy Forge</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Create, test, and deploy custom trading strategies</p>
        </div>
        <button
          onClick={() => {
            setEditingStrategy(null);
            setShowEditor(true);
          }}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 transition text-white font-bold text-sm"
        >
          <Plus size={18} />
          <span>New Strategy</span>
        </button>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-600/5 border border-emerald-500/20 flex items-start space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <CheckCircle size={18} className="text-emerald-400 mt-0.5" />
          <p className="text-sm text-emerald-300">{successMessage}</p>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-600/5 border border-rose-500/20 flex items-start space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle size={18} className="text-rose-400 mt-0.5" />
          <p className="text-sm text-rose-300">{error}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800">
        <button className="px-4 py-3 border-b-2 border-purple-500 text-purple-400 font-bold text-sm">
          My Strategies
        </button>
        <button className="px-4 py-3 border-b-2 border-transparent text-slate-500 hover:text-slate-300 font-bold text-sm transition">
          Templates
        </button>
      </div>

      {/* My Strategies Section */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-80 bg-slate-900/50 rounded-2xl border border-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : strategies.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {strategies.map((strategy) => (
            <StrategyCard
              key={strategy.id}
              strategy={strategy}
              onEdit={handleEditStrategy}
              onDelete={handleDeleteStrategy}
              onTest={handleBacktest}
              onActivate={handleActivateStrategy}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-12 text-center">
          <Sparkles size={48} className="mx-auto text-slate-500 mb-4 opacity-50" />
          <h3 className="text-lg font-bold text-slate-300 mb-2">No strategies yet</h3>
          <p className="text-slate-500 mb-6">Create your first trading strategy from scratch or use a template</p>
          <button
            onClick={() => {
              setEditingStrategy(null);
              setShowEditor(true);
            }}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 transition text-white font-bold"
          >
            <Plus size={20} />
            <span>Create Strategy</span>
          </button>
        </div>
      )}

      {/* Templates Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-200">Strategy Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {templates.map((template) => (
            <StrategyTemplate
              key={template.id}
              template={template}
              onSelect={handleCreateFromTemplate}
            />
          ))}
        </div>
      </div>

      {/* Editor Modal */}
      {showEditor && (
        <StrategyEditor
          strategy={editingStrategy}
          onSave={handleSaveStrategy}
          onCancel={() => {
            setShowEditor(false);
            setEditingStrategy(null);
          }}
          isLoading={isLoading}
        />
      )}

      {/* Backtest Results Modal */}
      {backtestResults && (
        <BacktestResults
          results={backtestResults}
          onClose={() => setBacktestResults(null)}
        />
      )}
    </div>
  );
}
