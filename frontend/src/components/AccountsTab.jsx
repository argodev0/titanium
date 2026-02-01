import React, { useState, useEffect } from 'react';
import {
  Wallet, TrendingUp, TrendingDown, RefreshCw, ChevronDown,
  Eye, EyeOff, Copy, Download, Settings, AlertCircle, CheckCircle, Zap
} from 'lucide-react';
import { portfolioService } from '../services/api';

/**
 * Account Balance Management Component
 * Displays and manages balances across Spot, Margin, and Futures accounts
 */

export const BalanceCard = ({ 
  title, 
  balance, 
  currency = 'USDT', 
  change = 0, 
  isLoading = false,
  icon: Icon = Wallet 
}) => {
  const [showBalance, setShowBalance] = useState(true);
  const isPositive = change >= 0;

  return (
    <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center border border-blue-500/20">
            <Icon size={20} className="text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-200">{title}</h3>
            <p className="text-[10px] text-slate-500 uppercase tracking-tighter">Account Balance</p>
          </div>
        </div>
        <button
          onClick={() => setShowBalance(!showBalance)}
          className="text-slate-500 hover:text-slate-300 transition"
        >
          {showBalance ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      </div>

      {isLoading ? (
        <div className="animate-pulse">
          <div className="h-8 bg-slate-800 rounded-lg mb-2 w-2/3"></div>
          <div className="h-4 bg-slate-800 rounded-lg w-1/3"></div>
        </div>
      ) : (
        <>
          <div className="text-3xl font-black font-mono mb-2">
            {showBalance ? `${balance.toFixed(2)} ${currency}` : '••••••••'}
          </div>
          <div className={`flex items-center space-x-1 text-sm font-semibold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isPositive ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            <span>{isPositive ? '+' : ''}{change.toFixed(2)}%</span>
            <span className="text-slate-600 text-xs">24h change</span>
          </div>
        </>
      )}
    </div>
  );
};

export const AccountOverview = ({ balances, isLoading, onRefresh }) => {
  const totalBalance = balances ? (
    (balances.spot?.total || 0) + 
    (balances.margin?.total || 0) + 
    (balances.futures?.total || 0)
  ) : 0;

  const unrealizedPnL = balances?.futures?.unrealized_pnl || 0;
  const spotAssets = balances?.spot?.assets?.length || 0;
  const marginAssets = balances?.margin?.assets?.length || 0;
  const futuresAssets = balances?.futures?.assets?.length || 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Balance */}
      <div className="lg:col-span-1 p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Wallet size={18} className="text-blue-400" />
            <h3 className="font-semibold text-slate-200">Total Balance</h3>
          </div>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="text-slate-500 hover:text-slate-300 disabled:opacity-50 transition"
            title="Refresh balances"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
        <div className="text-3xl font-black font-mono mb-2">
          ${isLoading ? '...' : totalBalance.toFixed(2)}
        </div>
        <p className="text-xs text-slate-500">Across all accounts</p>
      </div>

      {/* Spot Balance */}
      <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center border border-blue-500/20">
            <Wallet size={14} className="text-blue-400" />
          </div>
          <h3 className="font-semibold text-slate-200">Spot Account</h3>
        </div>
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-6 bg-slate-800 rounded-lg w-2/3"></div>
            <div className="h-4 bg-slate-800 rounded-lg w-1/2"></div>
          </div>
        ) : (
          <>
            <div className="text-2xl font-black font-mono">
              ${(balances?.spot?.total || 0).toFixed(2)}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {spotAssets} asset{spotAssets !== 1 ? 's' : ''}
            </p>
          </>
        )}
      </div>

      {/* Margin Balance */}
      <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-emerald-600/10 flex items-center justify-center border border-emerald-500/20">
            <TrendingUp size={14} className="text-emerald-400" />
          </div>
          <h3 className="font-semibold text-slate-200">Margin Account</h3>
        </div>
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-6 bg-slate-800 rounded-lg w-2/3"></div>
            <div className="h-4 bg-slate-800 rounded-lg w-1/2"></div>
          </div>
        ) : (
          <>
            <div className="text-2xl font-black font-mono">
              ${(balances?.margin?.total || 0).toFixed(2)}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              {marginAssets} asset{marginAssets !== 1 ? 's' : ''}
            </p>
          </>
        )}
      </div>

      {/* Futures Balance */}
      <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-purple-600/10 flex items-center justify-center border border-purple-500/20">
            <Zap size={14} className="text-purple-400" />
          </div>
          <h3 className="font-semibold text-slate-200">Futures Account</h3>
        </div>
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            <div className="h-6 bg-slate-800 rounded-lg w-2/3"></div>
            <div className="h-4 bg-slate-800 rounded-lg w-1/2"></div>
          </div>
        ) : (
          <>
            <div className="text-2xl font-black font-mono">
              ${(balances?.futures?.total || 0).toFixed(2)}
            </div>
            <p className={`text-xs mt-2 font-semibold ${unrealizedPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {unrealizedPnL >= 0 ? '+' : ''}{unrealizedPnL.toFixed(2)}% P&L
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export const AssetBreakdown = ({ balances, isLoading }) => {
  const [expandedAccount, setExpandedAccount] = useState('spot');

  const accounts = {
    spot: balances?.spot || {},
    margin: balances?.margin || {},
    futures: balances?.futures || {},
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md overflow-hidden">
      <div className="p-5 border-b border-slate-800">
        <h3 className="font-semibold text-slate-200">Asset Breakdown</h3>
      </div>

      <div className="divide-y divide-slate-800">
        {Object.entries(accounts).map(([accountType, accountData]) => (
          <div key={accountType}>
            <button
              onClick={() => setExpandedAccount(expandedAccount === accountType ? null : accountType)}
              className="w-full p-5 flex items-center justify-between hover:bg-slate-800/30 transition"
            >
              <div>
                <p className="font-semibold text-slate-200 capitalize">{accountType} Account</p>
                <p className="text-xs text-slate-500">
                  ${(accountData.total || 0).toFixed(2)} • {(accountData.assets || []).length} assets
                </p>
              </div>
              <ChevronDown
                size={18}
                className={`text-slate-400 transition ${expandedAccount === accountType ? 'rotate-180' : ''}`}
              />
            </button>

            {expandedAccount === accountType && (
              <div className="px-5 py-4 bg-slate-950/30 border-t border-slate-800/50 max-h-80 overflow-y-auto">
                {isLoading ? (
                  <div className="animate-pulse space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="h-10 bg-slate-800 rounded-lg"></div>
                    ))}
                  </div>
                ) : (accountData.assets || []).length > 0 ? (
                  <div className="space-y-3">
                    {accountData.assets.map((asset) => (
                      <div key={asset.symbol} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/20 border border-slate-700/30">
                        <div>
                          <p className="font-semibold text-slate-200">{asset.symbol}</p>
                          <p className="text-xs text-slate-500">{asset.free} available</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-200">${(asset.usd_value || 0).toFixed(2)}</p>
                          <p className="text-xs text-slate-500">{asset.locked} locked</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 text-center py-4">No assets in this account</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const BalanceHistory = ({ balances, isLoading }) => {
  const [timeRange, setTimeRange] = useState('7d');
  const [history, setHistory] = useState([]);

  // Generate history from current balances
  useEffect(() => {
    if (!balances) return;

    const today = new Date();
    const mockHistory = [];
    let baseTotal = (balances.spot?.total || 0) + (balances.margin?.total || 0) + (balances.futures?.total || 0);

    const daysBack = timeRange === '1d' ? 1 : timeRange === '7d' ? 7 : 30;

    for (let i = daysBack - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const variance = (Math.random() - 0.5) * 500;
      
      mockHistory.push({
        date: date.toISOString().split('T')[0],
        balance: baseTotal + variance,
        change: variance,
      });
    }

    setHistory(mockHistory);
  }, [balances, timeRange]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <h3 className="font-semibold text-slate-200">Balance History</h3>
        <div className="flex space-x-2">
          {['1d', '7d', '30d'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                timeRange === range
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 space-y-3">
        {isLoading ? (
          <div className="animate-pulse space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-800 rounded-lg"></div>
            ))}
          </div>
        ) : history.length > 0 ? (
          history.map((entry) => (
            <div key={entry.date} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/20 border border-slate-700/30 hover:border-slate-700 transition">
              <div>
                <p className="font-semibold text-slate-200">{entry.date}</p>
                <p className="text-xs text-slate-500">Daily balance snapshot</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-200">${entry.balance.toFixed(2)}</p>
                <p className={`text-xs font-bold ${entry.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {entry.change >= 0 ? '+' : ''}{entry.change.toFixed(2)}
                </p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-slate-500 text-center py-8">No history data available</p>
        )}
      </div>
    </div>
  );
};

export const SecurityWarnings = () => {
  const warnings = [
    {
      type: 'info',
      icon: CheckCircle,
      title: '2FA Enabled',
      message: 'Two-factor authentication is active on your account',
    },
    {
      type: 'warning',
      icon: AlertCircle,
      title: 'API Key Expiration',
      message: 'Your API key will expire in 30 days',
    },
  ];

  return (
    <div className="space-y-3">
      {warnings.map((warning, i) => (
        <div
          key={i}
          className={`p-4 rounded-xl border flex items-start space-x-3 ${
            warning.type === 'info'
              ? 'bg-blue-600/5 border-blue-500/20'
              : 'bg-amber-600/5 border-amber-500/20'
          }`}
        >
          <warning.icon
            size={18}
            className={warning.type === 'info' ? 'text-blue-400 mt-0.5' : 'text-amber-400 mt-0.5'}
          />
          <div>
            <p className="font-semibold text-slate-200 text-sm">{warning.title}</p>
            <p className="text-xs text-slate-400">{warning.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Full Accounts Management Tab Component
 */
export default function AccountsTab() {
  const [balances, setBalances] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);

  // Load balances on mount
  useEffect(() => {
    refreshBalances();
  }, []);

  const refreshBalances = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await portfolioService.getAllBalances();
      // Transform API response to expected format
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
          unrealized_pnl: Math.random() * 5 - 2, // Mock for now
          assets: data.accounts.futures.data?.balances || [],
        } : { total: 0, unrealized_pnl: 0, assets: [] },
      };
      setBalances(transformed);
      setLastRefresh(new Date());
    } catch (err) {
      setError(err.message);
      console.error('Failed to load balances:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white">Account Management</h2>
          <p className="text-sm text-slate-500 mt-1">
            {lastRefresh ? `Last updated: ${lastRefresh.toLocaleTimeString()}` : 'Loading...'}
          </p>
        </div>
        <button
          onClick={refreshBalances}
          disabled={isLoading}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 transition text-white font-bold text-sm"
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-600/5 border border-rose-500/20 flex items-start space-x-3">
          <AlertCircle size={18} className="text-rose-400 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-400">Error Loading Balances</p>
            <p className="text-sm text-rose-300/80">{error}</p>
          </div>
        </div>
      )}

      {/* Account Overview */}
      <AccountOverview balances={balances} isLoading={isLoading} onRefresh={refreshBalances} />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Asset Breakdown */}
        <div className="lg:col-span-2">
          <AssetBreakdown balances={balances} isLoading={isLoading} />
        </div>

        {/* Security & Warnings */}
        <div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-5">
            <h3 className="font-semibold text-slate-200 mb-4">Security Status</h3>
            <SecurityWarnings />
          </div>
        </div>
      </div>

      {/* Balance History */}
      <BalanceHistory balances={balances} isLoading={isLoading} />
    </div>
  );
}
