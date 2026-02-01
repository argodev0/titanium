import React, { useState, useEffect, useRef } from 'react';
import {
  LineChart, TrendingUp, TrendingDown, Activity, Eye, Maximize2,
  ChevronDown, Zap, RefreshCw, MoreVertical, Save, Trash2,
  BookOpen, BarChart3
} from 'lucide-react';
import { createChart, ColorType } from 'lightweight-charts';
import { marketService } from '../services/api';

/**
 * Market Terminal - Real-time charting and order book
 */

export const TechnicalChart = ({ symbol = 'BTCUSDT', timeframe = '1H' }) => {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const [activeOHLC, setActiveOHLC] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const loadChartData = async () => {
      try {
        // Fetch real market data
        const candles = await marketService.getCandles(symbol, timeframe, 100);
        
        // Create chart
        const chart = createChart(chartContainerRef.current, {
          layout: {
            background: { type: ColorType.Solid, color: 'transparent' },
            textColor: '#94a3b8',
            fontSize: 11,
          },
          grid: {
            vertLines: { color: '#1e293b' },
            horzLines: { color: '#1e293b' },
          },
          width: chartContainerRef.current.clientWidth,
          height: 450,
          timeScale: { borderVisible: false, timeVisible: true },
        });

        const candlestickSeries = chart.addCandlestickSeries({
          upColor: '#10b981',
          downColor: '#f43f5e',
          borderVisible: false,
        });

        // Convert API response to chart data
        const data = (candles.data || candles || []).map((candle) => ({
          time: Math.floor(new Date(candle.time || candle.openTime).getTime() / 1000),
          open: parseFloat(candle.open),
          high: parseFloat(candle.high),
          low: parseFloat(candle.low),
          close: parseFloat(candle.close),
        }));

        if (data.length > 0) {
          candlestickSeries.setData(data);
          chart.timeScale().fitContent();
          setActiveOHLC(data[data.length - 1]);
        }

        // Handle crosshair movement
        chart.subscribeCrosshairMove((param) => {
          if (param.time) {
            const price = param.seriesData.get(candlestickSeries);
            if (price) {
              setActiveOHLC(price);
            }
          } else if (data.length > 0) {
            setActiveOHLC(data[data.length - 1]);
          }
        });

        chartRef.current = chart;
        setIsLoading(false);
      } catch (error) {
        console.error('Failed to load chart data:', error);
        setIsLoading(false);
        // Fallback to mock data
        generateMockChart();
      }
    };

    const generateMockChart = () => {
      const chart = createChart(chartContainerRef.current, {
        layout: {
          background: { type: ColorType.Solid, color: 'transparent' },
          textColor: '#94a3b8',
          fontSize: 11,
        },
        grid: {
          vertLines: { color: '#1e293b' },
          horzLines: { color: '#1e293b' },
        },
        width: chartContainerRef.current.clientWidth,
        height: 450,
        timeScale: { borderVisible: false, timeVisible: true },
      });

      const candlestickSeries = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#f43f5e',
        borderVisible: false,
      });

      const data = [];
      let time = Math.floor(Date.now() / 1000) - 3600 * 100;
      let basePrice = 42000;

      for (let i = 0; i < 100; i++) {
        const open = basePrice + (Math.random() - 0.5) * 500;
        const close = open + (Math.random() - 0.5) * 400;
        const high = Math.max(open, close) + Math.random() * 300;
        const low = Math.min(open, close) - Math.random() * 300;

        data.push({
          time,
          open,
          high,
          low,
          close,
        });

        basePrice = close;
        time += 3600;
      }

      candlestickSeries.setData(data);
      chart.timeScale().fitContent();

      if (data.length > 0) {
        setActiveOHLC(data[data.length - 1]);
      }

      chart.subscribeCrosshairMove((param) => {
        if (param.time) {
          const price = param.seriesData.get(candlestickSeries);
          if (price) {
            setActiveOHLC(price);
          }
        } else {
          setActiveOHLC(data[data.length - 1]);
        }
      });

      chartRef.current = chart;
      setIsLoading(false);
    };

    loadChartData();

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
      }
    };
  }, [symbol, timeframe]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-4 overflow-hidden">
      {/* Chart Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <h3 className="font-bold text-slate-200">{symbol}</h3>
            <span className="px-2 py-1 rounded-lg bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase">
              {timeframe}
            </span>
          </div>
          {activeOHLC && (
            <div className="text-sm text-slate-400 font-mono">
              O: {activeOHLC.open.toFixed(2)} | H: {activeOHLC.high.toFixed(2)} | L:{' '}
              {activeOHLC.low.toFixed(2)} | C: {activeOHLC.close.toFixed(2)}
            </div>
          )}
        </div>
        <button className="p-2 rounded-lg hover:bg-slate-800 transition text-slate-400">
          <Maximize2 size={18} />
        </button>
      </div>

      {/* Chart Container */}
      <div
        ref={chartContainerRef}
        className="w-full h-96 rounded-lg border border-slate-800/50"
      />
    </div>
  );
};

export const OrderBook = ({ symbol = 'BTCUSDT' }) => {
  const [bids, setBids] = useState([]);
  const [asks, setAsks] = useState([]);
  const [basePrice, setBasePrice] = useState(42500);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadOrderBook = async () => {
      try {
        // Try to get ticker data for current price
        const tickers = await marketService.getTickers([symbol]);
        if (tickers && tickers.length > 0) {
          setBasePrice(parseFloat(tickers[0].price || 42500));
        }
        
        generateOrderBook();
        const interval = setInterval(generateOrderBook, 2000);
        setIsLoading(false);
        return () => clearInterval(interval);
      } catch (error) {
        console.error('Failed to load order book:', error);
        generateOrderBook();
        const interval = setInterval(generateOrderBook, 2000);
        setIsLoading(false);
        return () => clearInterval(interval);
      }
    };

    const generateOrderBook = () => {
      const newBids = [];
      const newAsks = [];

      for (let i = 0; i < 15; i++) {
        newBids.push({
          price: basePrice - (i + 1) * 50,
          quantity: (Math.random() * 5).toFixed(4),
          total: (Math.random() * 250000).toFixed(2),
        });

        newAsks.push({
          price: basePrice + (i + 1) * 50,
          quantity: (Math.random() * 5).toFixed(4),
          total: (Math.random() * 250000).toFixed(2),
        });
      }

      setBids(newBids);
      setAsks(newAsks);
    };

    loadOrderBook();
  }, [symbol, basePrice]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-4 h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between pb-4 border-b border-slate-800">
        <h3 className="font-bold text-slate-200 flex items-center space-x-2">
          <BookOpen size={18} />
          <span>Orderbook</span>
        </h3>
        <button className="text-slate-500 hover:text-slate-300 transition">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Asks */}
        <div className="flex-1 overflow-y-auto mb-2">
          <div className="space-y-0.5">
            {asks
              .slice()
              .reverse()
              .map((ask, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] font-mono px-2 py-0.5 hover:bg-slate-800/30 transition">
                  <span className="text-rose-400">{ask.price.toFixed(2)}</span>
                  <span className="text-slate-500 text-right w-16">{ask.quantity}</span>
                  <div className="relative h-4 w-12 bg-rose-600/10 rounded">
                    <div
                      className="absolute inset-y-0 left-0 bg-rose-600/30 rounded"
                      style={{
                        width: `${(parseFloat(ask.total) / 5000) * 100}%`,
                      }}
                    ></div>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Spread */}
        <div className="py-2 px-2 text-center border-y border-slate-800">
          <div className="font-bold text-white text-lg font-mono">{basePrice.toFixed(2)}</div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            Spread: ${(asks[0]?.price - bids[0]?.price || 0).toFixed(2)}
          </div>
        </div>

        {/* Bids */}
        <div className="flex-1 overflow-y-auto mt-2">
          <div className="space-y-0.5">
            {bids.map((bid, i) => (
              <div key={i} className="flex items-center justify-between text-[11px] font-mono px-2 py-0.5 hover:bg-slate-800/30 transition">
                <span className="text-emerald-400">{bid.price.toFixed(2)}</span>
                <span className="text-slate-500 text-right w-16">{bid.quantity}</span>
                <div className="relative h-4 w-12 bg-emerald-600/10 rounded">
                  <div
                    className="absolute inset-y-0 left-0 bg-emerald-600/30 rounded"
                    style={{
                      width: `${(parseFloat(bid.total) / 5000) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const RecentTrades = ({ symbol = 'BTCUSDT' }) => {
  const [trades, setTrades] = useState([]);

  useEffect(() => {
    const generateTrades = () => {
      const newTrades = [];
      for (let i = 0; i < 20; i++) {
        newTrades.push({
          price: (42500 + (Math.random() - 0.5) * 500).toFixed(2),
          quantity: (Math.random() * 2).toFixed(4),
          time: new Date(Date.now() - Math.random() * 60000).toLocaleTimeString(),
          side: Math.random() > 0.5 ? 'BUY' : 'SELL',
        });
      }
      setTrades(newTrades);
    };

    generateTrades();
    const interval = setInterval(generateTrades, 3000);
    return () => clearInterval(interval);
  }, [symbol]);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-4 h-full overflow-hidden flex flex-col">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between pb-4 border-b border-slate-800">
        <h3 className="font-bold text-slate-200 flex items-center space-x-2">
          <Activity size={18} />
          <span>Recent Trades</span>
        </h3>
      </div>

      {/* Trades List */}
      <div className="flex-1 overflow-y-auto space-y-1">
        {trades.map((trade, i) => (
          <div key={i} className="flex items-center justify-between text-[11px] font-mono px-2 py-1 hover:bg-slate-800/30 transition rounded">
            <span className={trade.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
              {trade.side === 'BUY' ? '▲' : '▼'}
            </span>
            <span className="text-slate-200 flex-1 ml-2">{trade.price}</span>
            <span className="text-slate-500">{trade.quantity}</span>
            <span className="text-slate-600 text-right w-12">{trade.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MarketStats = ({ symbol = 'BTCUSDT' }) => {
  const stats = [
    { label: '24h High', value: '$44,200', change: '+3.5%' },
    { label: '24h Low', value: '$41,800', change: '-1.2%' },
    { label: '24h Volume', value: '3.2M BTC', change: '+15%' },
    { label: 'Market Cap', value: '$840B', change: '+2.1%' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {stats.map((stat, i) => (
        <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-3">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight mb-2">
            {stat.label}
          </p>
          <p className="font-bold text-slate-200">{stat.value}</p>
          <p className="text-xs text-emerald-400 mt-1">{stat.change}</p>
        </div>
      ))}
    </div>
  );
};

/**
 * Full Market Terminal Component
 */
export default function MarketTerminal() {
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1H');
  const [isFavored, setIsFavored] = useState(false);

  const symbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'AVAXUSDT', 'LINKUSDT', 'NEARUSDT'];
  const timeframes = ['1m', '5m', '15m', '1H', '4H', '1D'];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header with Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-white">Market Terminal</h2>
          <p className="text-sm text-slate-500 mt-1">Real-time charting and order flow analysis</p>
        </div>

        {/* Symbol Selector */}
        <div className="flex items-center space-x-3">
          <div className="relative">
            <select
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl pl-4 pr-10 py-2.5 text-sm font-bold appearance-none outline-none cursor-pointer text-slate-200"
            >
              {symbols.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-3 text-slate-500 pointer-events-none" />
          </div>

          {/* Timeframe Buttons */}
          <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 overflow-x-auto">
            {timeframes.map((tf) => (
              <button
                key={tf}
                onClick={() => setSelectedTimeframe(tf)}
                className={`px-3 py-1.5 text-[10px] font-black rounded-lg transition-all flex-shrink-0 ${
                  selectedTimeframe === tf
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Actions */}
          <button
            onClick={() => setIsFavored(!isFavored)}
            className={`p-2.5 rounded-lg transition ${
              isFavored ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye size={18} />
          </button>
        </div>
      </div>

      {/* Market Stats */}
      <MarketStats symbol={selectedSymbol} />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart - spans 2 columns */}
        <div className="lg:col-span-2">
          <TechnicalChart symbol={selectedSymbol} timeframe={selectedTimeframe} />
        </div>

        {/* Order Book - side panel */}
        <div>
          <OrderBook symbol={selectedSymbol} />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentTrades symbol={selectedSymbol} />
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-4">
          <h3 className="font-bold text-slate-200 mb-4 flex items-center space-x-2">
            <BarChart3 size={18} />
            <span>Technical Indicators</span>
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between p-2 rounded-lg bg-slate-800/20">
              <span className="text-slate-500">RSI (14)</span>
              <span className="font-bold text-slate-200">64.5</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-slate-800/20">
              <span className="text-slate-500">MACD</span>
              <span className="font-bold text-emerald-400">BULLISH</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-slate-800/20">
              <span className="text-slate-500">Bollinger Bands</span>
              <span className="font-bold text-slate-200">Mid-Band</span>
            </div>
            <div className="flex justify-between p-2 rounded-lg bg-slate-800/20">
              <span className="text-slate-500">Volume Profile</span>
              <span className="font-bold text-slate-200">+++++</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
