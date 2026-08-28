import React, { useState } from 'react';
import { BacktestParams } from '../../types';
import { Sliders, Play, RotateCcw, AlertTriangle } from 'lucide-react';

interface BacktestFormProps {
  onRunBacktest: (params: BacktestParams) => void;
  isLoading: boolean;
}

export const BacktestForm: React.FC<BacktestFormProps> = ({ onRunBacktest, isLoading }) => {
  const [symbol, setSymbol] = useState<string>('NIFTY');
  const [strategyType, setStrategyType] = useState<string>('SHORT_STRADDLE');
  const [startDate, setStartDate] = useState<string>('2024-01-01');
  const [endDate, setEndDate] = useState<string>('2026-08-28');
  const [capital, setCapital] = useState<number>(150000);
  const [stopLossPct, setStopLossPct] = useState<number>(30); // 30% premium SL
  const [slippageBps, setSlippageBps] = useState<number>(25); // 25 bps

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunBacktest({
      symbol,
      strategy_type: strategyType,
      start_date: startDate,
      end_date: endDate,
      capital_allocated: capital,
      stop_loss_pct: stopLossPct > 0 ? stopLossPct / 100.0 : null,
      slippage_bps: slippageBps,
      brokerage_per_order: 20.0
    });
  };

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-xl p-5 border border-slate-800 space-y-4 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Custom Strategy & Risk Engine Parameters
          </h3>
        </div>
        <span className="text-slate-500 text-[11px]">Zero-Lookahead Point-in-Time Backtesting</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Instrument */}
        <div>
          <label className="block text-slate-400 mb-1">Benchmark Index:</label>
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="NIFTY">NIFTY 50 (NSE | Lot: 65 | Weekly Tue)</option>
            <option value="BANKNIFTY">BANK NIFTY (NSE | Lot: 30 | Monthly Tue)</option>
            <option value="SENSEX">BSE SENSEX (BSE | Lot: 20 | Weekly Thu)</option>
            <option value="FINNIFTY">FINNIFTY (NSE | Lot: 60 | Monthly)</option>
            <option value="MIDCPNIFTY">MIDCAP NIFTY (NSE | Lot: 120 | Monthly)</option>
          </select>
        </div>

        {/* Strategy Type */}
        <div>
          <label className="block text-slate-400 mb-1">Strategy Type:</label>
          <select
            value={strategyType}
            onChange={(e) => setStrategyType(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
          >
            <option value="SHORT_STRADDLE">ATM Short Straddle (Sell Call + Put)</option>
            <option value="LONG_STRADDLE">ATM Long Straddle (Buy Call + Put)</option>
            <option value="SHORT_STRANGLE">OTM Short Strangle (±1% Offset)</option>
            <option value="LONG_STRANGLE">OTM Long Strangle (±1% Offset)</option>
          </select>
        </div>

        {/* Capital */}
        <div>
          <label className="block text-slate-400 mb-1">Capital Allocated (₹):</label>
          <input
            type="number"
            value={capital}
            onChange={(e) => setCapital(parseFloat(e.target.value) || 100000)}
            step="10000"
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Date Range */}
        <div>
          <label className="block text-slate-400 mb-1">Start Date:</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-slate-400 mb-1">End Date:</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Stop Loss & Slippage */}
        <div>
          <label className="block text-slate-400 mb-1">
            Intraday Stop-Loss on Combined Premium (%):
          </label>
          <input
            type="number"
            value={stopLossPct}
            onChange={(e) => setStopLossPct(parseFloat(e.target.value) || 0)}
            min="0"
            max="100"
            className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-slate-800">
        <div className="flex items-center space-x-2 text-slate-500 text-[11px]">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          <span>Full Budget 2026 tax rates applied: 0.15% STT on options sell side.</span>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="flex items-center space-x-2 px-6 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all disabled:opacity-50 shadow-lg shadow-emerald-500/20"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{isLoading ? 'Running Quant Backtest...' : 'Execute Backtest'}</span>
        </button>
      </div>
    </form>
  );
};
