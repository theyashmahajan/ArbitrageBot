import React from 'react';
import { X, ArrowRight, ShieldCheck, Clock, Layers, Calendar, CheckCircle2 } from 'lucide-react';
import { TradeDetail } from '../../types';
import { formatRupees, formatPercent, formatDate } from '../../utils/formatters';
import { PayoffChart } from './PayoffChart';
import { CostBreakdown } from './CostBreakdown';
import { GreeksPanel } from './GreeksPanel';

interface TradeModalProps {
  trade: TradeDetail | null;
  onClose: () => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({ trade, onClose }) => {
  if (!trade) return null;

  const isWin = trade.pnl.net_pnl >= 0;
  const isLive = trade.data_provenance === 'LIVE_PAPER';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#0d121d] border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${isWin ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold font-mono text-white">
                  {trade.symbol} {trade.strategy_type}
                </h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300">
                  {formatDate(trade.trade_date)}
                </span>
                {isLive ? (
                  <span className="flex items-center space-x-1 text-xs bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span>LIVE_PAPER</span>
                  </span>
                ) : (
                  <span className="text-xs bg-slate-800 text-slate-400 border border-slate-700 px-2 py-0.5 rounded font-mono">
                    BACKTESTED
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Strikes: CE {trade.strike_call} / PE {trade.strike_put} | Lot Size: {trade.lot_size} ({trade.exchange})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* PnL Top Summary Card */}
          <div className={`rounded-xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
            isWin ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-rose-950/20 border-rose-500/30'
          }`}>
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">Net Realized Trade P&L</span>
              <div className="flex items-baseline space-x-3 mt-1">
                <span className={`text-3xl font-extrabold font-mono ${isWin ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatRupees(trade.pnl.net_pnl, true)}
                </span>
                <span className={`text-sm font-bold font-mono ${isWin ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ({formatPercent(trade.pnl.net_pnl_pct)})
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-1">
                Capital Allocated: {formatRupees(trade.pnl.capital_allocated)}
              </p>
            </div>

            <div className="flex items-center space-x-6 text-xs font-mono">
              <div>
                <div className="text-slate-500">Gross Trade P&L</div>
                <div className={`text-base font-bold ${trade.pnl.gross_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatRupees(trade.pnl.gross_pnl, true)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Costs/Taxes</div>
                <div className="text-base font-bold text-rose-400">
                  -{formatRupees(trade.pnl.total_costs)}
                </div>
              </div>
            </div>
          </div>

          {/* Intraday Lifecycle Timeline (9:20 Entry -> 3:15 Exit) */}
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-5">
            <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-4 flex items-center space-x-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Intraday Trade Execution Lifecycle</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
              {/* Entry Box */}
              <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-emerald-400 font-bold uppercase">1. Entry Position (09:20 IST)</span>
                  <span className="text-slate-500">SELL TO OPEN</span>
                </div>
                <div className="space-y-1.5 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Futures Ref Price:</span>
                    <span className="font-semibold text-white">{formatRupees(trade.entry.futures_price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CE Strike {trade.strike_call} Fill:</span>
                    <span className="font-semibold">{formatRupees(trade.entry.call_price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PE Strike {trade.strike_put} Fill:</span>
                    <span className="font-semibold">{formatRupees(trade.entry.put_price)}</span>
                  </div>
                  <div className="border-t border-slate-800 pt-1.5 flex justify-between font-bold text-emerald-400">
                    <span>Combined Premium Collected:</span>
                    <span>{formatRupees(trade.entry.combined_premium)}</span>
                  </div>
                </div>
              </div>

              {/* Exit Box */}
              <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-cyan-400 font-bold uppercase">2. Exit Square-off (15:15 IST)</span>
                  <span className="text-slate-500">BUY TO CLOSE</span>
                </div>
                <div className="space-y-1.5 text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Futures Ref Price:</span>
                    <span className="font-semibold text-white">{formatRupees(trade.exit.futures_price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CE Strike {trade.strike_call} Fill:</span>
                    <span className="font-semibold">{formatRupees(trade.exit.call_price)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">PE Strike {trade.strike_put} Fill:</span>
                    <span className="font-semibold">{formatRupees(trade.exit.put_price)}</span>
                  </div>
                  <div className="border-t border-slate-800 pt-1.5 flex justify-between font-bold text-cyan-400">
                    <span>Combined Premium Paid Back:</span>
                    <span>{formatRupees(trade.exit.combined_premium)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Payoff Chart & Greeks Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <PayoffChart payoff={trade.payoff} strategyType={trade.strategy_type} />
            <div className="space-y-6">
              <GreeksPanel greeks={trade.greeks} lotSize={trade.lot_size} />
              <CostBreakdown costs={trade.pnl.cost_breakdown} tradeDate={trade.trade_date} />
            </div>
          </div>

          {/* Standing Disclaimer Footnote */}
          <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-lg text-[11px] font-mono text-slate-400 flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              {trade.disclaimer} Full regulatory itemization applied: STT 0.15% (post-Budget 2026), 18% GST on brokerage/exchange fees, flat ₹20/order brokerage, and slippage haircut.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
