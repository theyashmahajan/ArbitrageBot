import React from 'react';
import { CostBreakdown as CostBreakdownType } from '../../types';
import { formatRupees } from '../../utils/formatters';
import { Receipt, ShieldCheck } from 'lucide-react';

interface CostBreakdownProps {
  costs: CostBreakdownType;
  tradeDate: string;
}

export const CostBreakdown: React.FC<CostBreakdownProps> = ({ costs, tradeDate }) => {
  const isPostBudget2026 = tradeDate >= '2026-04-01';

  return (
    <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 font-mono text-xs">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <div className="flex items-center space-x-2">
          <Receipt className="w-4 h-4 text-amber-400" />
          <span className="text-slate-300 font-semibold uppercase tracking-wider">Itemized Tax & Fee Receipt</span>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400">
          {isPostBudget2026 ? 'Budget 2026 Rates (STT 0.15%)' : 'Standard Rates (STT 0.10%)'}
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-slate-400">
          <span>Brokerage (4 Executed Legs @ ₹20):</span>
          <span className="text-slate-200 font-semibold">{formatRupees(costs.brokerage)}</span>
        </div>

        <div className="flex justify-between text-slate-400">
          <span className="flex items-center space-x-1">
            <span>STT (Securities Transaction Tax):</span>
            <span className="text-[10px] text-amber-400">({isPostBudget2026 ? '0.15%' : '0.10%'})</span>
          </span>
          <span className="text-slate-200 font-semibold">{formatRupees(costs.stt)}</span>
        </div>

        <div className="flex justify-between text-slate-400">
          <span>Exchange Turnover Charges:</span>
          <span className="text-slate-200 font-semibold">{formatRupees(costs.exchange_charges)}</span>
        </div>

        <div className="flex justify-between text-slate-400">
          <span>GST (18% on Brokerage + Exch):</span>
          <span className="text-slate-200 font-semibold">{formatRupees(costs.gst)}</span>
        </div>

        <div className="flex justify-between text-slate-400">
          <span>SEBI Turnover & Stamp Duty:</span>
          <span className="text-slate-200 font-semibold">{formatRupees(costs.sebi_charges + costs.stamp_duty)}</span>
        </div>

        <div className="flex justify-between text-slate-400">
          <span>Slippage & Half-Spread Friction (25 bps):</span>
          <span className="text-slate-200 font-semibold">{formatRupees(costs.slippage)}</span>
        </div>

        <div className="border-t border-slate-800 pt-2.5 flex justify-between text-sm font-bold">
          <span className="text-slate-300">Total Transaction Costs:</span>
          <span className="text-rose-400">-{formatRupees(costs.total_costs)}</span>
        </div>
      </div>
    </div>
  );
};
