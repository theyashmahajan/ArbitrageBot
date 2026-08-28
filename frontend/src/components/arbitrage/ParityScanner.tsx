import React, { useState } from 'react';
import { ParityScanResponse, ParityStrike } from '../../types';
import { formatRupees, formatPercent } from '../../utils/formatters';
import { Zap, AlertCircle, ArrowUpRight, ArrowDownRight, Sliders, CheckCircle2 } from 'lucide-react';

interface ParityScannerProps {
  data: ParityScanResponse | null;
  hurdle: number;
  onHurdleChange: (h: number) => void;
  onRefresh: () => void;
  selectedSymbol: string;
}

export const ParityScanner: React.FC<ParityScannerProps> = ({
  data,
  hurdle,
  onHurdleChange,
  onRefresh,
  selectedSymbol
}) => {
  if (!data) {
    return (
      <div className="glass-panel rounded-xl p-8 text-center text-slate-500 font-mono text-xs">
        Loading Put-Call Parity Option Chain Scanner...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <h3 className="text-base sm:text-lg font-bold font-mono text-white">
              Put-Call Parity Scanner ({data.symbol})
            </h3>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Formula: <span className="text-cyan-400">C - P = e^(-rT) · (F - K)</span> | Reference Futures: <strong>{formatRupees(data.futures_price)}</strong>
          </p>
        </div>

        <div className="flex items-center space-x-4 font-mono text-xs">
          <div className="flex items-center space-x-2 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700">
            <Sliders className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-400">Cost Hurdle:</span>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.5"
              value={hurdle}
              onChange={(e) => onHurdleChange(parseFloat(e.target.value))}
              className="w-20 accent-emerald-500"
            />
            <span className="text-white font-bold">₹{hurdle.toFixed(1)}/unit</span>
          </div>

          <button
            onClick={onRefresh}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 font-bold transition-all"
          >
            Re-scan Chain
          </button>
        </div>
      </div>

      {/* Parity Scanner Table */}
      <div className="glass-panel rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Strike</th>
                <th className="py-3 px-3">Call LTP</th>
                <th className="py-3 px-3">Put LTP</th>
                <th className="py-3 px-3">Observed (C - P)</th>
                <th className="py-3 px-3">Theoretical Parity</th>
                <th className="py-3 px-3">Deviation</th>
                <th className="py-3 px-4 text-right">Arbitrage Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {data.strikes.map((s: ParityStrike) => {
                const isATM = Math.abs(s.strike - data.futures_price) < 30;
                return (
                  <tr
                    key={s.strike}
                    className={`hover:bg-slate-800/30 transition-colors ${
                      isATM ? 'bg-cyan-950/20' : ''
                    } ${s.arbitrage_detected ? 'bg-amber-950/20' : ''}`}
                  >
                    <td className="py-3 px-4 font-bold text-white flex items-center space-x-2">
                      <span>{s.strike}</span>
                      {isATM && (
                        <span className="text-[9px] px-1.5 py-0.2 bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded font-bold">
                          ATM
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      <div>{formatRupees(s.call_ltp)}</div>
                      <div className="text-[10px] text-slate-500">IV: {s.call_iv}%</div>
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      <div>{formatRupees(s.put_ltp)}</div>
                      <div className="text-[10px] text-slate-500">IV: {s.put_iv}%</div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-white">
                      {formatRupees(s.observed_spread, true)}
                    </td>
                    <td className="py-3 px-3 text-slate-400">
                      {formatRupees(s.theoretical_spread, true)}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`font-bold ${Math.abs(s.deviation) > hurdle ? 'text-amber-400' : 'text-slate-400'}`}>
                        {formatRupees(s.deviation, true)} ({s.deviation_pct}%)
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {s.arbitrage_detected ? (
                        <div className="inline-flex flex-col items-end">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center space-x-1">
                            <Zap className="w-3 h-3 text-amber-400" />
                            <span>{s.arbitrage_type} ARB</span>
                          </span>
                          <span className="text-[10px] text-emerald-400 mt-0.5">
                            Net Edge: +{formatRupees(s.estimated_net_profit)}/unit
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-[11px] flex items-center justify-end space-x-1">
                          <CheckCircle2 className="w-3 h-3 text-slate-600" />
                          <span>Within Hurdle</span>
                        </span>
                      )}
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
