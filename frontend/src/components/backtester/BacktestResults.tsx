import React from 'react';
import { BacktestResponse } from '../../types';
import { formatRupees, formatPercent, formatDate } from '../../utils/formatters';
import { EquityCurve } from '../analytics/EquityCurve';
import { StatCard } from '../analytics/StatCard';
import {
  TrendingUp,
  Percent,
  AlertTriangle,
  Award,
  Activity,
  ShieldAlert,
  ArrowDownRight,
  Scale
} from 'lucide-react';

interface BacktestResultsProps {
  results: BacktestResponse | null;
  onSelectTrade: (dateStr: string) => void;
}

export const BacktestResults: React.FC<BacktestResultsProps> = ({ results, onSelectTrade }) => {
  if (!results) return null;

  const sc = results.scorecard;
  const isNetPositive = sc.total_net_pnl >= 0;

  return (
    <div className="space-y-6">
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          label="Total Net P&L"
          value={formatRupees(sc.total_net_pnl, true)}
          subtitle={`Total Return: ${formatPercent(sc.total_return_pct)}`}
          icon={Award}
          highlight={isNetPositive}
          danger={!isNetPositive}
        />

        <StatCard
          label="Win Rate"
          value={`${sc.win_rate_pct}%`}
          subtitle={`${sc.win_days}W / ${sc.loss_days}L / ${sc.flat_days}F`}
          icon={Percent}
          highlight={sc.win_rate_pct > 60}
        />

        <StatCard
          label="Profit Factor"
          value={sc.profit_factor}
          subtitle="Gains / Losses"
          icon={Scale}
          highlight={sc.profit_factor > 1.5}
        />

        <StatCard
          label="Max Single-Day Loss"
          value={formatRupees(sc.max_single_day_loss)}
          subtitle="Worst tail shock day"
          icon={AlertTriangle}
          danger={true}
          tooltip="Crucial metric for short options: indicates largest single-session loss."
        />

        <StatCard
          label="Max Drawdown"
          value={`-${sc.max_drawdown_pct.toFixed(2)}%`}
          subtitle={formatRupees(sc.max_drawdown_amount)}
          icon={ShieldAlert}
          danger={sc.max_drawdown_pct > 15}
        />

        <StatCard
          label="Sharpe Ratio"
          value={sc.sharpe_ratio.toFixed(2)}
          subtitle={`Sortino: ${sc.sortino_ratio.toFixed(2)}`}
          icon={Activity}
          tooltip={sc.sharpe_disclaimer}
        />
      </div>

      {/* Equity Curve */}
      <EquityCurve
        data={results.equity_curve}
        symbol={results.symbol}
        strategy={results.strategy_type}
        capitalAllocated={results.capital_allocated}
      />

      {/* Recent Trades Table */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white uppercase tracking-wider">
            Backtest Trade Log ({results.trades.length} Sessions)
          </h4>
          <span className="text-slate-500 text-[11px]">Click row to inspect trade lifecycle</span>
        </div>

        <div className="max-h-72 overflow-y-auto border border-slate-800/80 rounded-lg">
          <table className="w-full text-left">
            <thead className="bg-slate-900 sticky top-0 border-b border-slate-800 text-slate-400 text-[11px] uppercase">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Strategy</th>
                <th className="py-2.5 px-3">Strikes</th>
                <th className="py-2.5 px-3">Entry Combined</th>
                <th className="py-2.5 px-3">Exit Combined</th>
                <th className="py-2.5 px-3">Gross P&L</th>
                <th className="py-2.5 px-3">Costs</th>
                <th className="py-2.5 px-3 text-right">Net P&L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {results.trades.map((t: any) => {
                const isWin = t.net_pnl >= 0;
                return (
                  <tr
                    key={t.trade_date}
                    onClick={() => onSelectTrade(t.trade_date)}
                    className="hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-2 px-3 font-bold text-white">{formatDate(t.trade_date)}</td>
                    <td className="py-2 px-3 text-slate-300">{t.strategy_type}</td>
                    <td className="py-2 px-3 text-slate-400">CE {t.strike_call} / PE {t.strike_put}</td>
                    <td className="py-2 px-3 font-semibold text-emerald-400">
                      {formatRupees(t.entry_call_price + t.entry_put_price)}
                    </td>
                    <td className="py-2 px-3 font-semibold text-cyan-400">
                      {formatRupees(t.exit_call_price + t.exit_put_price)}
                    </td>
                    <td className="py-2 px-3 text-slate-300">{formatRupees(t.gross_pnl, true)}</td>
                    <td className="py-2 px-3 text-rose-400">-{formatRupees(t.total_costs)}</td>
                    <td className={`py-2 px-3 text-right font-bold ${isWin ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {formatRupees(t.net_pnl, true)} ({formatPercent(t.net_pnl_pct)})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
