import React from 'react';
import { LucideIcon, Info } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  change?: string;
  isPositive?: boolean;
  icon: LucideIcon;
  tooltip?: string;
  highlight?: boolean;
  danger?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtitle,
  change,
  isPositive,
  icon: Icon,
  tooltip,
  highlight,
  danger
}) => {
  return (
    <div
      className={`glass-panel rounded-xl p-4 sm:p-5 relative overflow-hidden transition-all duration-200 border ${
        danger
          ? 'border-rose-500/30 bg-rose-950/10 hover:border-rose-500/50'
          : highlight
          ? 'border-emerald-500/30 bg-emerald-950/10 hover:border-emerald-500/50'
          : 'border-slate-800 hover:border-slate-700'
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
          <span>{label}</span>
          {tooltip && (
            <span className="group relative cursor-help">
              <Info className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300 transition-colors" />
              <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-52 p-2 bg-slate-900 border border-slate-700 text-slate-200 text-[11px] rounded shadow-xl z-50 normal-case font-normal">
                {tooltip}
              </span>
            </span>
          )}
        </span>
        <div
          className={`p-2 rounded-lg ${
            danger
              ? 'bg-rose-500/10 text-rose-400'
              : highlight
              ? 'bg-emerald-500/10 text-emerald-400'
              : 'bg-slate-800/80 text-slate-400'
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-baseline space-x-2">
          <span
            className={`text-xl sm:text-2xl font-bold font-mono tracking-tight ${
              danger
                ? 'text-rose-400'
                : highlight
                ? 'text-emerald-400'
                : 'text-white'
            }`}
          >
            {value}
          </span>
          {change && (
            <span
              className={`text-xs font-semibold font-mono ${
                isPositive ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {change}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-slate-400 mt-1 font-mono">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
