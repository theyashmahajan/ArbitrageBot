import React from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, FileText, Scale, Lock, Info } from 'lucide-react';

export const RegulatoryCenter: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl mx-auto font-mono text-xs">
      {/* Title */}
      <div className="glass-panel rounded-xl p-6 border border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Regulatory Compliance, Risk Disclosures & Integrity Charter
            </h2>
            <p className="text-slate-400 mt-0.5">
              Radical honesty in quantitative index derivatives simulation & paper trading.
            </p>
          </div>
        </div>
      </div>

      {/* SEBI Study Highlights */}
      <div className="glass-panel rounded-xl p-6 border border-rose-500/30 bg-rose-950/10 space-y-4">
        <div className="flex items-center space-x-2 text-rose-400 font-bold text-sm">
          <AlertTriangle className="w-5 h-5" />
          <h3 className="uppercase tracking-wider">SEBI Retail F&O Study Findings (FY22 – FY26)</h3>
        </div>

        <p className="text-slate-300 leading-relaxed">
          The Securities and Exchange Board of India (SEBI) has published extensive empirical research analyzing individual retail participation in India's equity derivatives segment:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900/80 p-4 rounded-xl border border-rose-500/20">
            <div className="text-2xl font-extrabold text-rose-400">93%</div>
            <div className="text-slate-300 font-semibold mt-1">Individual Traders Lost Money</div>
            <div className="text-slate-500 text-[11px] mt-0.5">Across FY22–FY24 study period</div>
          </div>

          <div className="bg-slate-900/80 p-4 rounded-xl border border-rose-500/20">
            <div className="text-2xl font-extrabold text-rose-400">&gt; ₹1.8 Lakh Cr</div>
            <div className="text-slate-300 font-semibold mt-1">Aggregate Retail Losses</div>
            <div className="text-slate-500 text-[11px] mt-0.5">Net financial loss over 3 years</div>
          </div>

          <div className="bg-slate-900/80 p-4 rounded-xl border border-rose-500/20">
            <div className="text-2xl font-extrabold text-rose-400">~92%</div>
            <div className="text-slate-300 font-semibold mt-1">Losses from Options Trading</div>
            <div className="text-slate-500 text-[11px] mt-0.5">Options buying and naked selling</div>
          </div>
        </div>

        <p className="text-slate-400 text-[11px]">
          <strong>Core takeaway:</strong> "Always profitable" claims in index options are structurally misleading. Short volatility strategies profit incrementally during quiet sessions but carry unbounded tail risk during large index gap moves. Our platform models these tail risk shocks transparently.
        </p>
      </div>

      {/* Provenance & Integrity Policy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold">
            <CheckCircle2 className="w-4 h-4" />
            <h4 className="uppercase">1. Data Provenance & Zero Lookahead Bias</h4>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Every P&L record and heatmap cell carries an unalterable <code className="text-emerald-400 bg-slate-900 px-1 py-0.5 rounded">data_provenance</code> tag:
          </p>
          <ul className="list-disc list-inside text-slate-400 space-y-1.5">
            <li><strong className="text-emerald-400">LIVE_PAPER:</strong> Captured daily in real-time at market entry (09:20) and exit (15:15).</li>
            <li><strong className="text-slate-300">BACKTESTED:</strong> Computed historically with strict point-in-time rules without lookahead.</li>
            <li><strong>No Cherry-Picking:</strong> All pre-configured index/strategy combinations are published regardless of performance.</li>
          </ul>
        </div>

        <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
          <div className="flex items-center space-x-2 text-cyan-400 font-bold">
            <Scale className="w-4 h-4" />
            <h4 className="uppercase">2. Budget 2026 Compliant Cost Engine</h4>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Every simulation accounts for the complete Indian regulatory tax and brokerage schedule:
          </p>
          <ul className="list-disc list-inside text-slate-400 space-y-1.5">
            <li><strong>STT on Options:</strong> 0.15% on sell premium (effective 1 April 2026).</li>
            <li><strong>Exchange Turnover:</strong> NSE (0.0505%) / BSE (0.005%) on premium.</li>
            <li><strong>GST:</strong> 18% on (Brokerage + Exchange transaction fees).</li>
            <li><strong>Brokerage & Friction:</strong> Flat ₹20/order leg + 25 bps bid-ask half-spread.</li>
          </ul>
        </div>
      </div>

      {/* Pricing Methodology */}
      <div className="glass-panel rounded-xl p-5 border border-slate-800 space-y-3">
        <div className="flex items-center space-x-2 text-amber-400 font-bold">
          <FileText className="w-4 h-4" />
          <h4 className="uppercase">3. Black-76 European Pricing Model</h4>
        </div>
        <p className="text-slate-300 leading-relaxed">
          Indian index options (Nifty, Bank Nifty, Sensex) are European-style and cash-settled against the underlying index. We implement the standard Black-76 formula on the futures reference price:
        </p>
        <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-slate-300 text-[11px]">
          <code>
            d1 = [ln(F/K) + (σ²/2)·T] / (σ·√T)<br />
            d2 = d1 − σ·√T<br />
            Call = e^(−r·T) · [F·N(d1) − K·N(d2)]<br />
            Put  = e^(−r·T) · [K·N(−d2) − F·N(−d1)]
          </code>
        </div>
      </div>
    </div>
  );
};
