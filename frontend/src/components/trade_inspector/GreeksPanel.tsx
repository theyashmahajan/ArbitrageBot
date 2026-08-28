import React from 'react';
import { GreeksData } from '../../types';
import { formatRupees } from '../../utils/formatters';
import { Gauge, Clock, Activity, Zap } from 'lucide-react';

interface GreeksPanelProps {
  greeks: GreeksData;
  lotSize: number;
}

export const GreeksPanel: React.FC<GreeksPanelProps> = ({ greeks, lotSize }) => {
  return (
    <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 font-mono text-xs">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2">
          <Gauge className="w-4 h-4 text-cyan-400" />
          <span className="text-slate-300 font-semibold uppercase tracking-wider">Option Greeks at Entry (09:20)</span>
        </div>
        <span className="text-[10px] text-slate-400">Black-76 Model</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase">Net Delta</div>
          <div className="text-sm font-bold text-white mt-0.5">
            {greeks.net_delta !== undefined ? greeks.net_delta : '0.00'}
          </div>
          <div className="text-[10px] text-slate-500">Directional bias</div>
        </div>

        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase flex items-center space-x-1">
            <Clock className="w-3 h-3 text-emerald-400" />
            <span>Daily Theta</span>
          </div>
          <div className="text-sm font-bold text-emerald-400 mt-0.5">
            {greeks.theta_daily_rupees !== undefined ? `+${formatRupees(greeks.theta_daily_rupees)}` : '+₹0'}
          </div>
          <div className="text-[10px] text-slate-500">Time decay per day</div>
        </div>

        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase flex items-center space-x-1">
            <Zap className="w-3 h-3 text-amber-400" />
            <span>Net Vega</span>
          </div>
          <div className="text-sm font-bold text-amber-400 mt-0.5">
            {greeks.vega !== undefined ? greeks.vega : '0.00'}
          </div>
          <div className="text-[10px] text-slate-500">Sensitivity to 1% IV</div>
        </div>

        <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800">
          <div className="text-slate-500 text-[10px] uppercase flex items-center space-x-1">
            <Activity className="w-3 h-3 text-purple-400" />
            <span>Implied Vol (IV)</span>
          </div>
          <div className="text-sm font-bold text-purple-400 mt-0.5">
            {greeks.iv !== undefined ? `${greeks.iv}%` : '15.0%'}
          </div>
          <div className="text-[10px] text-slate-500">Annualized vol</div>
        </div>
      </div>
    </div>
  );
};
