import React from 'react';

export const HeatmapLegend: React.FC = () => {
  const buckets = [
    { label: 'Large Gain (> +1.0%)', color: 'bg-emerald-500 border-emerald-400' },
    { label: 'Moderate Gain (0 to +1.0%)', color: 'bg-emerald-700/60 border-emerald-600/50' },
    { label: 'Flat (0.0%)', color: 'bg-slate-800 border-slate-700' },
    { label: 'Moderate Loss (0 to -1.5%)', color: 'bg-rose-700/60 border-rose-600/50' },
    { label: 'Tail Loss (< -1.5%)', color: 'bg-red-600 border-red-500' },
    { label: 'Holiday / Non-Trading', color: 'bg-slate-900/40 border-slate-800 opacity-50' },
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-2 text-xs font-mono text-slate-400">
      <div className="flex items-center flex-wrap gap-3">
        <span className="text-slate-500 uppercase tracking-wider font-semibold">P&L Scale:</span>
        {buckets.map((b) => (
          <div key={b.label} className="flex items-center space-x-1.5">
            <span className={`w-3 h-3 rounded-sm border ${b.color}`}></span>
            <span className="text-slate-400">{b.label}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center space-x-4 border-l border-slate-800 pl-4">
        <div className="flex items-center space-x-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span className="text-emerald-400 font-semibold">LIVE_PAPER</span>
        </div>
        <div className="flex items-center space-x-1.5">
          <span className="w-3 h-3 rounded-sm bg-slate-800 border border-slate-600 backtested-hatch"></span>
          <span className="text-slate-400 font-semibold">BACKTESTED</span>
        </div>
      </div>
    </div>
  );
};
