import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
  Area,
  ComposedChart
} from 'recharts';
import { PayoffData } from '../../types';
import { formatRupees } from '../../utils/formatters';

interface PayoffChartProps {
  payoff: PayoffData;
  strategyType: string;
}

export const PayoffChart: React.FC<PayoffChartProps> = ({ payoff, strategyType }) => {
  return (
    <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3 text-xs font-mono">
        <span className="text-slate-400 font-semibold uppercase tracking-wider">
          Expiry Payoff Profile & Breakevens
        </span>
        <div className="flex items-center space-x-3 text-slate-400">
          <span>Lower BE: <strong className="text-emerald-400 font-mono">{formatRupees(payoff.lower_breakeven)}</strong></span>
          <span>Upper BE: <strong className="text-emerald-400 font-mono">{formatRupees(payoff.upper_breakeven)}</strong></span>
        </div>
      </div>

      <div className="h-56 w-full font-mono text-xs">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={payoff.points} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="spot_price"
              stroke="#64748b"
              fontSize={10}
              tickFormatter={(v) => `₹${v}`}
            />
            <YAxis
              stroke="#64748b"
              fontSize={10}
              tickFormatter={(v) => `₹${v}`}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-slate-900 border border-slate-700 p-2.5 rounded shadow-xl text-xs font-mono">
                      <p className="text-slate-400">Expiry Spot: <strong className="text-white">₹{data.spot_price}</strong></p>
                      <p className={data.pnl >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        Gross P&L: {formatRupees(data.pnl, true)}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <ReferenceLine y={0} stroke="#475569" strokeWidth={1.5} />
            <ReferenceLine x={payoff.lower_breakeven} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'BE Low', fill: '#10b981', fontSize: 10, position: 'top' }} />
            <ReferenceLine x={payoff.upper_breakeven} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'BE High', fill: '#10b981', fontSize: 10, position: 'top' }} />
            <Area
              type="monotone"
              dataKey="pnl"
              fill="rgba(16, 185, 129, 0.1)"
              stroke="transparent"
            />
            <Line
              type="monotone"
              dataKey="pnl"
              stroke="#10b981"
              strokeWidth={2.5}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-400 border-t border-slate-900 pt-2">
        <span>Max Profit: <strong className="text-emerald-400">{typeof payoff.max_profit === 'number' ? formatRupees(payoff.max_profit) : payoff.max_profit}</strong></span>
        <span>Max Risk: <strong className="text-rose-400">{typeof payoff.max_loss === 'number' ? formatRupees(payoff.max_loss) : payoff.max_loss}</strong></span>
        <span>Premium Collected: <strong className="text-cyan-400">{formatRupees(payoff.entry_credit_total)}</strong></span>
      </div>
    </div>
  );
};
