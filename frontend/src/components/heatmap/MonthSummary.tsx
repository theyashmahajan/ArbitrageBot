import React from 'react';
import { MonthSummary as MonthSummaryType } from '../../types';
import { formatRupees, formatPercent } from '../../utils/formatters';
import { Award, TrendingUp, TrendingDown, Percent, Hash } from 'lucide-react';

interface MonthSummaryProps {
  summary: MonthSummaryType;
  monthName: string;
  year: number;
}

export const MonthSummary: React.FC<MonthSummaryProps> = ({ summary, monthName, year }) => {
  const isNetPositive = summary.total_net_pnl >= 0;

  return (
    <div className="glass-panel rounded-xl p-4 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center space-x-3">
        <div className={`p-2.5 rounded-lg ${isNetPositive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
          <Award className="w-5 h-5" />
        </div>
        <div>
          <span className="text-xs text-slate-400 font-mono uppercase tracking-wider">{monthName} {year} Net Realized P&L</span>
          <div className="flex items-baseline space-x-2">
            <span className={`text-xl font-bold font-mono ${isNetPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
              {formatRupees(summary.total_net_pnl, true)}
            </span>
            <span className="text-xs text-slate-400 font-mono">
              (Gross: {formatRupees(summary.total_gross_pnl)} | Taxes/Fees: -{formatRupees(summary.total_costs)})
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-4 text-xs font-mono">
        <div className="bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center space-x-2">
          <Hash className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400">Sessions:</span>
          <span className="text-white font-bold">{summary.trade_count}</span>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center space-x-2">
          <Percent className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400">Win Rate:</span>
          <span className="text-cyan-400 font-bold">{summary.win_rate_pct}%</span>
          <span className="text-slate-500">({summary.win_days}W / {summary.loss_days}L)</span>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center space-x-2">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">Best Day:</span>
          <span className="text-emerald-400 font-bold">{formatRupees(summary.best_day_pnl, true)}</span>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-lg flex items-center space-x-2">
          <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
          <span className="text-slate-400">Worst Day:</span>
          <span className="text-rose-400 font-bold">{formatRupees(summary.worst_day_pnl)}</span>
        </div>
      </div>
    </div>
  );
};
