import React, { useState, useEffect } from 'react';
import { Activity, ShieldAlert, Clock, TrendingUp, Zap, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { formatRupees, formatPercent } from '../../utils/formatters';
import { LiveStatus } from '../../types';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  liveStatus: LiveStatus | null;
  selectedSymbol: string;
  setSelectedSymbol: (sym: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  liveStatus,
  selectedSymbol,
  setSelectedSymbol
}) => {
  const [istTime, setIstTime] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      };
      setIstTime(now.toLocaleTimeString('en-IN', options) + ' IST');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'strategy_lab', label: 'Volatility Strategy Lab', icon: TrendingUp },
    { id: 'arbitrage_radar', label: 'Arbitrage Radar', icon: Zap },
    { id: 'backtester', label: 'Strategy Backtester', icon: Activity },
    { id: 'compliance', label: 'SEBI Risk & Methodology', icon: ShieldAlert },
  ];

  return (
    <header className="border-b border-slate-800/80 bg-[#0a0e17]/90 backdrop-blur-md sticky top-0 z-40">
      {/* Top Regulatory Banner */}
      <div className="bg-gradient-to-r from-amber-950/40 via-amber-900/30 to-amber-950/40 border-b border-amber-500/20 px-4 py-1.5 text-xs text-amber-300/90 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="font-medium">
            SIMULATED PAPER TRADING & QUANT ANALYTICS — NO REAL ORDERS ARE PLACED.
          </span>
          <span className="text-amber-400/60 hidden md:inline">
            SEBI Study: 9 out of 10 individual traders in equity F&O incur net losses.
          </span>
        </div>
        <div className="flex items-center space-x-3 text-[11px] text-slate-400">
          <span className="flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-emerald-400 font-mono font-medium">SIMULATION ACTIVE</span>
          </span>
          <span className="font-mono text-slate-300 flex items-center space-x-1">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>{istTime || 'Market Hours'}</span>
          </span>
        </div>
      </div>

      {/* Main Header Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Ticker */}
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('strategy_lab')}>
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-400 to-cyan-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Activity className="w-5 h-5 text-slate-950 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-lg tracking-tight text-white font-mono">QUANT<span className="text-emerald-400">INDEX</span></span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono font-semibold">INDIA</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-none">Options Strategy & Arbitrage Platform</p>
              </div>
            </div>

            {/* Live Ticker Snapshot */}
            {liveStatus && (
              <div className="hidden lg:flex items-center space-x-4 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono">
                <div className="flex items-center space-x-1.5">
                  <span className="text-slate-400 font-semibold">{liveStatus.symbol} FUT:</span>
                  <span className="text-white font-bold">{formatRupees(liveStatus.futures_ltp)}</span>
                </div>
                <div className="w-px h-3 bg-slate-800"></div>
                <div className="flex items-center space-x-1.5">
                  <span className="text-slate-400">ATM:</span>
                  <span className="text-cyan-400 font-semibold">{liveStatus.atm_strike}</span>
                </div>
                <div className="w-px h-3 bg-slate-800"></div>
                <div className="flex items-center space-x-1.5">
                  <span className="text-slate-400">Today's MTM:</span>
                  <span className={`font-bold flex items-center ${liveStatus.net_mtm >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {liveStatus.net_mtm >= 0 ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
                    {formatRupees(liveStatus.net_mtm, true)} ({formatPercent(liveStatus.net_mtm_pct)})
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center space-x-1 sm:space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
