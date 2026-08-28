import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine
} from 'recharts';
import { BasisHistoryResponse, BasisDataPoint } from '../../types';
import { formatRupees, formatDate } from '../../utils/formatters';
import { LineChart as ChartIcon, Zap } from 'lucide-react';

interface BasisTrackerProps {
  data: BasisHistoryResponse | null;
}

export const BasisTracker: React.FC<BasisTrackerProps> = ({ data }) => {
  if (!data || data.history.length === 0) {
    return (
      <div className="glass-panel rounded-xl p-8 text-center text-slate-500 font-mono text-xs">
        Loading Cash-and-Carry Basis Data...
      </div>
    );
  }

  const latest = data.history[data.history.length - 1];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ChartIcon className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base sm:text-lg font-bold font-mono text-white">
              Futures Cash-and-Carry Basis Tracker ({data.symbol})
            </h3>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Formula: <span className="text-cyan-400">F_fair = S · e^((r - q) · T)</span> (Risk-free: 6.5% | Div Yield: 1.2%)
          </p>
        </div>

        {latest && (
          <div className="flex items-center space-x-4 font-mono text-xs">
            <div className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg">
              <span className="text-slate-400">Observed Basis:</span>{' '}
              <strong className="text-white">+{formatRupees(latest.observed_basis)}</strong>
            </div>
            <div className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-lg">
              <span className="text-slate-400">Annualized Basis Yield:</span>{' '}
              <strong className="text-emerald-400">{latest.annualized_basis_yield_pct}%</strong>
            </div>
          </div>
        )}
      </div>

      {/* Basis Chart */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800">
        <div className="h-72 w-full font-mono text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.history} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="date_str"
                stroke="#64748b"
                fontSize={10}
                tickFormatter={(v) => formatDate(v).substring(0, 6)}
              />
              <YAxis
                stroke="#64748b"
                fontSize={10}
                domain={['auto', 'auto']}
                tickFormatter={(v) => `₹${v}`}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d: BasisDataPoint = payload[0].payload;
                    return (
                      <div className="bg-slate-900 border border-slate-700 p-3 rounded-xl shadow-2xl text-xs font-mono">
                        <div className="text-slate-400 mb-1 font-bold">{formatDate(d.date_str)}</div>
                        <div className="space-y-1">
                          <p className="text-white">Spot Index: <strong>{formatRupees(d.spot_price)}</strong></p>
                          <p className="text-cyan-400">Futures LTP: <strong>{formatRupees(d.futures_price)}</strong></p>
                          <p className="text-amber-400">Fair Futures: <strong>{formatRupees(d.fair_futures_price)}</strong></p>
                          <p className="text-emerald-400">Basis Spread: <strong>{formatRupees(d.observed_basis, true)}</strong></p>
                          <p className="text-purple-400">Annualized Yield: <strong>{d.annualized_basis_yield_pct}%</strong></p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="futures_price"
                stroke="#06b6d4"
                strokeWidth={2}
                name="Observed Futures Price"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="fair_futures_price"
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                name="Theoretical Fair Value (Cost-of-Carry)"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="spot_price"
                stroke="#94a3b8"
                strokeWidth={1.5}
                name="Spot Index Price"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
