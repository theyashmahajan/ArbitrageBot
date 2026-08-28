import React from 'react';
import { BookOpen, Scale, Zap } from 'lucide-react';

export const ArbitrageEducation: React.FC = () => {
  return (
    <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-4">
      <div className="flex items-center space-x-2">
        <BookOpen className="w-5 h-5 text-amber-400" />
        <h3 className="text-base font-bold font-mono text-white">
          Quantitative Guide: True Arbitrage vs Directional Straddles
        </h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
          <div className="flex items-center space-x-2 text-amber-400 font-bold">
            <Scale className="w-4 h-4" />
            <span>1. Put-Call Parity (Conversion & Reversal)</span>
          </div>
          <p className="text-slate-300">
            <strong>Formula:</strong> <span className="text-cyan-400">C - P = e^(-rT) · (F - K)</span>. When market prices deviate from parity:
          </p>
          <ul className="list-disc list-inside text-slate-400 space-y-1">
            <li><strong>Conversion:</strong> If Call is overpriced & Put underpriced &rarr; Sell Call, Buy Put, Buy Futures to lock risk-free spread.</li>
            <li><strong>Reversal:</strong> If Put is overpriced & Call underpriced &rarr; Buy Call, Sell Put, Short Futures.</li>
          </ul>
          <p className="text-[11px] text-slate-500 italic">
            *In modern electronic markets, HFT and institutional co-location desks capture these micro-windows within milliseconds.
          </p>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold">
            <Zap className="w-4 h-4" />
            <span>2. Cash-and-Carry Basis Arbitrage</span>
          </div>
          <p className="text-slate-300">
            <strong>Formula:</strong> <span className="text-cyan-400">F_fair = S · e^((r - q) · T)</span>
          </p>
          <ul className="list-disc list-inside text-slate-400 space-y-1">
            <li>If Futures trade rich relative to Spot + Cost of Carry &rarr; Buy physical cash basket (Spot) and Sell index futures to capture the carry yield.</li>
            <li>This is what India's regulated "Arbitrage Mutual Funds" execute for steady, low-risk single-digit annual returns.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
