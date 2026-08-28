import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine
} from 'recharts';
import { EquityPoint } from '../../types';
import { formatRupees, formatPercent, formatDate } from '../../utils/formatters';
import { TrendingUp, ShieldAlert, BarChart3 } from 'lucide-react';

interface EquityCurveProps {
  data: EquityPoint[];
  symbol: string;
  strategy: string;
  capitalAllocated: number;
}

export const EquityCurve: React.FC<EquityCurveProps> = ({
  data,
  symbol,
  strategy,
  capitalAllocated
}) => {
  const [showBenchmark, setShowBenchmark] = useState<boolean>(true);

  if (!data || data.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-8 text-center text-slate-500 font-mono text-xs">
        No equity curve data available for current selection.
      </div>
    );
  }

  const latestPoint = data[data.length - 1];
  const maxDrawdown = Math.max(...data.map((d) => d.drawdown_pct));

  return (
    <div className="space-y-4">
      {/* Equity Chart Header */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base sm:text-lg font-bold font-mono text-white">
                Cumulative Equity Curve & Benchmark
              </h3>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              {symbol} ({strategy}) vs Spot Index Buy & Hold
            </p>
          </div>

          <div className="flex items-center space-x-4 font-mono text-xs">
            <label className="flex items-center space-x-2 text-slate-300 cursor-pointer bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700">
              <input
                type="checkbox"
                checked={showBenchmark}
                onChange={(e) => setShowBenchmark(e.target.checked)}
                className="rounded border-slate-700 text-emerald-500 focus:ring-0"
              />
              <span>Compare Spot Buy & Hold</span>
            </label>
          </div>
        </div>

        {/* Main Equity Curve Chart */}
        <div className="h-72 w-full font-mono text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="trade_date"
                stroke="#64748b"
                fontSize={10}
                tickFormatter={(v) => formatDate(v).substring(0, 6)}
              />
              <YAxis
                stroke="#64748b"
                fontSize={10}
                domain={['auto', 'auto']}
                tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d: EquityPoint = payload[0].payload;
                    return (
                      <div className="bg-slate-900/95 border border-slate-700 p-3 rounded-xl shadow-2xl text-xs font-mono">
                        <div className="text-slate-400 mb-1 font-bold">{formatDate(d.trade_date)}</div>
                        <div className="space-y-1">
                          <p className="text-emerald-400">
                            Strategy Equity: <strong>{formatRupees(d.equity)}</strong>
                          </p>
                          <p className={d.net_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            Daily P&L: {formatRupees(d.net_pnl, true)} ({formatPercent(d.net_pnl_pct)})
                          </p>
                          <p className="text-rose-400">
                            Underwater Drawdown: <strong>-{d.drawdown_pct.toFixed(2)}%</strong> ({formatRupees(d.drawdown_amount)})
                          </p>
                          {showBenchmark && (
                            <p className="text-cyan-400">
                              Spot Index Benchmark: <strong>{formatRupees(d.benchmark_equity)}</strong>
                            </p>
                          )}
                          <div className="mt-1 pt-1 border-t border-slate-800 text-[10px] text-slate-500">
                            Provenance: {d.data_provenance}
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="equity"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#equityGrad)"
                name="Strategy Equity"
              />
              {showBenchmark && (
                <Line
                  type="monotone"
                  dataKey="benchmark_equity"
                  stroke="#06b6d4"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                  name="Spot Benchmark"
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Underwater Drawdown Subchart */}
        <div className="mt-6 pt-4 border-t border-slate-800/80">
          <div className="flex items-center justify-between mb-2 text-xs font-mono">
            <span className="text-slate-400 font-semibold flex items-center space-x-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Underwater Drawdown Profile (Peak-to-Trough %)</span>
            </span>
            <span className="text-rose-400 font-bold">
              Max Drawdown: -{maxDrawdown.toFixed(2)}%
            </span>
          </div>

          <div className="h-28 w-full font-mono text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="trade_date"
                  stroke="#64748b"
                  fontSize={9}
                  tickFormatter={(v) => formatDate(v).substring(0, 6)}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={9}
                  tickFormatter={(v) => `-${v}%`}
                  domain={[0, 'auto']}
                  reversed={true}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d: EquityPoint = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-slate-700 p-2 rounded shadow-xl text-xs font-mono">
                          <p className="text-slate-400">{formatDate(d.trade_date)}</p>
                          <p className="text-rose-400 font-bold">Drawdown: -{d.drawdown_pct.toFixed(2)}%</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="drawdown_pct"
                  stroke="#ef4444"
                  fill="rgba(239, 68, 68, 0.2)"
                  strokeWidth={1.5}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
