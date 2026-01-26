import React, { useState, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, PieChart, BarChart3, Activity,
  ArrowUpRight, ArrowDownRight, Target, Zap, Eye, EyeOff, Filter
} from 'lucide-react';
import { portfolioService, botService } from '../services/api';

/**
 * Portfolio Dashboard Component
 * Displays portfolio allocation, performance, and positions
 */

export const PortfolioAllocation = ({ balances, isLoading }) => {
  const spot = balances?.spot?.total || 0;
  const margin = balances?.margin?.total || 0;
  const futures = balances?.futures?.total || 0;
  const total = spot + margin + futures;

  const spotPercent = total > 0 ? (spot / total) * 100 : 0;
  const marginPercent = total > 0 ? (margin / total) * 100 : 0;
  const futuresPercent = total > 0 ? (futures / total) * 100 : 0;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-slate-200 flex items-center space-x-2">
          <PieChart size={18} />
          <span>Portfolio Allocation</span>
        </h3>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-slate-800 rounded-lg"></div>
          <div className="grid grid-cols-3 gap-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-10 bg-slate-800 rounded-lg"></div>)}
          </div>
        </div>
      ) : (
        <>
          {/* Simple Pie Chart Alternative */}
          <div className="mb-6 flex items-end justify-center h-40 space-x-2">
            <div
              className="bg-blue-500 rounded-t-lg"
              style={{ height: `${spotPercent * 1.5}%`, minHeight: '20px' }}
              title="Spot"
            ></div>
            <div
              className="bg-emerald-500 rounded-t-lg"
              style={{ height: `${marginPercent * 1.5}%`, minHeight: '20px' }}
              title="Margin"
            ></div>
            <div
              className="bg-purple-500 rounded-t-lg"
              style={{ height: `${futuresPercent * 1.5}%`, minHeight: '20px' }}
              title="Futures"
            ></div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-blue-600/10 border border-blue-500/20">
              <p className="text-[10px] text-blue-400 font-bold uppercase tracking-tight">Spot</p>
              <p className="font-bold text-slate-200 text-sm">{spotPercent.toFixed(1)}%</p>
              <p className="text-xs text-slate-500">${spot.toFixed(2)}</p>
            </div>
            <div className="p-3 rounded-lg bg-emerald-600/10 border border-emerald-500/20">
              <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-tight">Margin</p>
              <p className="font-bold text-slate-200 text-sm">{marginPercent.toFixed(1)}%</p>
              <p className="text-xs text-slate-500">${margin.toFixed(2)}</p>
            </div>
            <div className="p-3 rounded-lg bg-purple-600/10 border border-purple-500/20">
              <p className="text-[10px] text-purple-400 font-bold uppercase tracking-tight">Futures</p>
              <p className="font-bold text-slate-200 text-sm">{futuresPercent.toFixed(1)}%</p>
              <p className="text-xs text-slate-500">${futures.toFixed(2)}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const PerformanceMetrics = ({ isLoading }) => {
  const metrics = [
    {
      label: 'Total P&L',
      value: '+$2,450.50',
      percentage: '+15.8%',
      trend: 'up',
      icon: TrendingUp,
    },
    {
      label: '30d Return',
      value: '+12.4%',
      percentage: '+$1,820',
      trend: 'up',
      icon: BarChart3,
    },
    {
      label: 'Max Drawdown',
      value: '-8.2%',
      percentage: '$-1,240',
      trend: 'down',
      icon: TrendingDown,
    },
    {
      label: 'Sharpe Ratio',
      value: '2.15',
      percentage: 'Risk-adjusted return',
      trend: 'up',
      icon: Target,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric, i) => (
        <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{metric.label}</p>
            <metric.icon
              size={18}
              className={metric.trend === 'up' ? 'text-emerald-400' : 'text-rose-400'}
            />
          </div>
          {isLoading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-6 bg-slate-800 rounded-lg w-2/3"></div>
              <div className="h-4 bg-slate-800 rounded-lg w-1/2"></div>
            </div>
          ) : (
            <>
              <div className="font-bold text-slate-200 text-lg mb-1">{metric.value}</div>
              <p className={`text-xs ${metric.trend === 'up' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {metric.percentage}
              </p>
            </>
          )}
        </div>
      ))}
    </div>
  );
};

export const ActivePositions = ({ isLoading }) => {
  const [positions, setPositions] = useState([
    {
      id: '1',
      symbol: 'BTCUSDT',
      side: 'LONG',
      entry: 42500.50,
      current: 43200.75,
      quantity: 0.5,
      unrealized_pnl: 350.125,
      percentage: 1.64,
      exchange: 'Binance Futures',
      leverage: '10x',
    },
    {
      id: '2',
      symbol: 'ETHUSDT',
      side: 'LONG',
      entry: 2250.00,
      current: 2310.50,
      quantity: 2.0,
      unrealized_pnl: 121.00,
      percentage: 2.68,
      exchange: 'Binance Futures',
      leverage: '5x',
    },
  ]);

  const [expandedPosition, setExpandedPosition] = useState(null);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <h3 className="font-semibold text-slate-200 flex items-center space-x-2">
          <Activity size={18} />
          <span>Active Positions</span>
        </h3>
        <span className="text-xs font-bold text-slate-500 bg-slate-800 px-2 py-1 rounded-lg">
          {positions.length} positions
        </span>
      </div>

      <div className="divide-y divide-slate-800">
        {isLoading ? (
          <div className="p-5 animate-pulse space-y-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-12 bg-slate-800 rounded-lg"></div>)}
          </div>
        ) : positions.length > 0 ? (
          positions.map((position) => (
            <div key={position.id}>
              <button
                onClick={() => setExpandedPosition(expandedPosition === position.id ? null : position.id)}
                className="w-full p-5 flex items-center justify-between hover:bg-slate-800/30 transition"
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className="flex items-center space-x-2">
                    <div
                      className={`px-2 py-1 rounded-lg font-bold text-xs ${
                        position.side === 'LONG'
                          ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-600/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {position.side}
                    </div>
                    <div>
                      <p className="font-bold text-slate-200">{position.symbol}</p>
                      <p className="text-xs text-slate-500">{position.leverage} leverage</p>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <p className={`font-bold ${position.unrealized_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {position.unrealized_pnl >= 0 ? '+' : ''}{position.unrealized_pnl.toFixed(2)}
                  </p>
                  <p className={`text-xs ${position.unrealized_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {position.unrealized_pnl >= 0 ? '+' : ''}{position.percentage.toFixed(2)}%
                  </p>
                </div>
              </button>

              {expandedPosition === position.id && (
                <div className="px-5 py-4 bg-slate-950/30 border-t border-slate-800/50">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Entry</p>
                      <p className="font-semibold text-slate-200">${position.entry.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Current</p>
                      <p className="font-semibold text-slate-200">${position.current.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Quantity</p>
                      <p className="font-semibold text-slate-200">{position.quantity}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">Exchange</p>
                      <p className="font-semibold text-slate-200 text-sm">{position.exchange}</p>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-800/50 flex space-x-2">
                    <button className="flex-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition">
                      Close Position
                    </button>
                    <button className="flex-1 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm transition">
                      Edit Limits
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="p-8 text-center">
            <p className="text-slate-500">No open positions</p>
          </div>
        )}
      </div>
    </div>
  );
};

export const RecentTrades = ({ isLoading }) => {
  const [trades, setTrades] = useState([
    {
      id: '1',
      symbol: 'BTCUSDT',
      side: 'BUY',
      entry: 42500.00,
      exit: 43200.75,
      quantity: 0.5,
      pnl: 350.375,
      time: '2024-01-26T14:30:00Z',
      duration: '2h 15m',
    },
    {
      id: '2',
      symbol: 'ETHUSDT',
      side: 'SELL',
      entry: 2350.00,
      exit: 2310.50,
      quantity: 2.0,
      pnl: 79.00,
      time: '2024-01-26T12:00:00Z',
      duration: '4h 30m',
    },
  ]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
      <div className="p-5 border-b border-slate-800">
        <h3 className="font-semibold text-slate-200">Recent Trades</h3>
      </div>

      <div className="divide-y divide-slate-800 max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="p-5 animate-pulse space-y-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-slate-800 rounded-lg"></div>)}
          </div>
        ) : trades.length > 0 ? (
          trades.map((trade) => (
            <div key={trade.id} className="p-5 flex items-center justify-between hover:bg-slate-800/30 transition">
              <div className="flex items-center space-x-4 flex-1">
                <div
                  className={`px-2 py-1 rounded-lg font-bold text-xs ${
                    trade.side === 'BUY'
                      ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20'
                      : 'bg-rose-600/10 text-rose-400 border border-rose-500/20'
                  }`}
                >
                  {trade.side}
                </div>
                <div>
                  <p className="font-bold text-slate-200">{trade.symbol}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(trade.time).toLocaleString()} • {trade.duration}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={`font-bold ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {trade.pnl >= 0 ? '+' : ''}{trade.pnl.toFixed(2)}
                </p>
                <p className="text-xs text-slate-500">
                  @ ${trade.exit.toFixed(2)}
                </p>
              </div>
            </div>
          ))
        ) : (
          <div className="p-8 text-center">
            <p className="text-slate-500">No trades yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Main Portfolio Dashboard
 */
export default function PortfolioTab({ balances, isLoading }) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black tracking-tight text-white">Portfolio Dashboard</h2>
        <p className="text-sm text-slate-500 mt-1">Monitor your assets and positions</p>
      </div>

      {/* Performance Metrics */}
      <PerformanceMetrics isLoading={isLoading} />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PortfolioAllocation balances={balances} isLoading={isLoading} />
        <RecentTrades isLoading={isLoading} />
      </div>

      {/* Positions */}
      <ActivePositions isLoading={isLoading} />
    </div>
  );
}
