import React from 'react';
import { ArrowLeftRight, CheckCircle2, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

export const StrategyCompare: React.FC = () => {
  return (
    <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-4">
      <div className="flex items-center space-x-2">
        <ArrowLeftRight className="w-5 h-5 text-cyan-400" />
        <h3 className="text-base font-bold font-mono text-white">
          Structural Symmetry: Short Straddle vs. Long Straddle
        </h3>
      </div>
      <p className="text-xs text-slate-400">
        In index options, options trading is structurally zero-sum before transaction costs. Comparing both sides demonstrates why short volatility is not risk-free arbitrage.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
        {/* Short Straddle */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-emerald-400 font-bold">
            <span className="flex items-center space-x-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>SHORT STRADDLE (Sell ATM CE + PE)</span>
            </span>
            <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
              High Win Rate (~72%)
            </span>
          </div>

          <p className="text-slate-300">
            <strong>Edge:</strong> Collects daily time decay (positive Theta). Wins on quiet, range-bound sessions when the index stays near strike $K$.
          </p>

          <div className="p-2.5 bg-rose-950/20 border border-rose-500/20 rounded-lg text-rose-300 text-[11px] flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>
              <strong>Tail Risk:</strong> Negative Gamma. Sharp market moves (e.g. Budget days, election volatility) create large unbounded losses that can erase weeks of theta profits in hours.
            </span>
          </div>
        </div>

        {/* Long Straddle */}
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-cyan-400 font-bold">
            <span className="flex items-center space-x-1.5">
              <TrendingDown className="w-4 h-4" />
              <span>LONG STRADDLE (Buy ATM CE + PE)</span>
            </span>
            <span className="text-[10px] bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
              Low Win Rate (~28%)
            </span>
          </div>

          <p className="text-slate-300">
            <strong>Edge:</strong> Positive Gamma & Vega. Profits explosively during large trending moves or volatility spikes with strictly capped loss.
          </p>

          <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 text-[11px] flex items-start space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
            <span>
              <strong>Cost:</strong> Suffers daily theta bleed during quiet sessions. Wins infrequently but generates large asymmetric payoffs when volatility explodes.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
