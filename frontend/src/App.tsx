import React, { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { CalendarHeatmap } from './components/heatmap/CalendarHeatmap';
import { EquityCurve } from './components/analytics/EquityCurve';
import { StatCard } from './components/analytics/StatCard';
import { StrategyCompare } from './components/analytics/StrategyCompare';
import { TradeModal } from './components/trade_inspector/TradeModal';
import { ParityScanner } from './components/arbitrage/ParityScanner';
import { BasisTracker } from './components/arbitrage/BasisTracker';
import { ArbitrageEducation } from './components/arbitrage/ArbitrageEducation';
import { BacktestForm } from './components/backtester/BacktestForm';
import { BacktestResults } from './components/backtester/BacktestResults';
import { RegulatoryCenter } from './components/compliance/RegulatoryCenter';

import { api } from './services/api';
import {
  HeatmapMonthResponse,
  TradeDetail,
  EquityCurveResponse,
  StatsResponse,
  ParityScanResponse,
  BasisHistoryResponse,
  BacktestParams,
  BacktestResponse,
  LiveStatus
} from './types';
import { formatRupees, formatPercent } from './utils/formatters';
import {
  TrendingUp,
  Award,
  Percent,
  AlertTriangle,
  Activity,
  ShieldAlert,
  Sliders,
  Scale,
  RefreshCw
} from 'lucide-react';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('strategy_lab');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('NIFTY');
  const [selectedStrategy, setSelectedStrategy] = useState<string>('SHORT_STRADDLE');
  const [currentYear, setCurrentYear] = useState<number>(2026);
  const [currentMonth, setCurrentMonth] = useState<number>(8); // August 2026

  // Data states
  const [heatmapData, setHeatmapData] = useState<HeatmapMonthResponse | null>(null);
  const [equityData, setEquityData] = useState<EquityCurveResponse | null>(null);
  const [statsData, setStatsData] = useState<StatsResponse | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<TradeDetail | null>(null);
  const [liveStatus, setLiveStatus] = useState<LiveStatus | null>(null);

  // Arbitrage Radar states
  const [parityData, setParityData] = useState<ParityScanResponse | null>(null);
  const [basisData, setBasisData] = useState<BasisHistoryResponse | null>(null);
  const [hurdleCost, setHurdleCost] = useState<number>(2.0);

  // Backtester states
  const [backtestResults, setBacktestResults] = useState<BacktestResponse | null>(null);
  const [isBacktesting, setIsBacktesting] = useState<boolean>(false);

  // Loading state
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Fetch Strategy Lab Data
  const loadStrategyData = async () => {
    setIsLoading(true);
    try {
      const [hRes, eqRes, stRes, lRes] = await Promise.all([
        api.getMonthHeatmap(selectedSymbol, currentYear, currentMonth, selectedStrategy),
        api.getEquityCurve(selectedSymbol, selectedStrategy),
        api.getStats(selectedSymbol, selectedStrategy),
        api.getLiveStatus()
      ]);
      setHeatmapData(hRes);
      setEquityData(eqRes);
      setStatsData(stRes);
      setLiveStatus(lRes);
    } catch (err) {
      console.error('Failed to load strategy data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch Arbitrage Radar Data
  const loadArbitrageData = async () => {
    try {
      const [pRes, bRes] = await Promise.all([
        api.getParityScan(selectedSymbol, hurdleCost),
        api.getBasisHistory(selectedSymbol, 60)
      ]);
      setParityData(pRes);
      setBasisData(bRes);
    } catch (err) {
      console.error('Failed to load arbitrage data:', err);
    }
  };

  useEffect(() => {
    loadStrategyData();
  }, [selectedSymbol, selectedStrategy, currentYear, currentMonth]);

  useEffect(() => {
    if (activeTab === 'arbitrage_radar') {
      loadArbitrageData();
    }
  }, [activeTab, selectedSymbol, hurdleCost]);

  // Handle Trade Inspection Click
  const handleSelectDay = async (dateStr: string) => {
    try {
      const trade = await api.getTradeDetail(selectedSymbol, dateStr, selectedStrategy);
      setSelectedTrade(trade);
    } catch (err) {
      console.error('Failed to load trade detail:', err);
    }
  };

  // Run Backtest
  const handleRunBacktest = async (params: BacktestParams) => {
    setIsBacktesting(true);
    try {
      const res = await api.runBacktest(params);
      setBacktestResults(res);
    } catch (err) {
      console.error('Backtest error:', err);
    } finally {
      setIsBacktesting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#070a10] text-slate-100 font-sans">
      {/* Global Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        liveStatus={liveStatus}
        selectedSymbol={selectedSymbol}
        setSelectedSymbol={setSelectedSymbol}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Strategy Lab View */}
        {activeTab === 'strategy_lab' && (
          <div className="space-y-6">
            {/* Control Bar: Instrument & Strategy Switchers */}
            <div className="glass-panel rounded-xl p-4 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
              {/* Instrument Pills */}
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono text-slate-500 uppercase tracking-wider font-semibold mr-1">
                  Index:
                </span>
                {['NIFTY', 'BANKNIFTY', 'SENSEX', 'FINNIFTY', 'MIDCPNIFTY'].map((sym) => (
                  <button
                    key={sym}
                    onClick={() => setSelectedSymbol(sym)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                      selectedSymbol === sym
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                        : 'bg-slate-900 text-slate-400 border border-slate-700 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>

              {/* Strategy Selector */}
              <div className="flex items-center space-x-2 font-mono text-xs">
                <span className="text-slate-500 uppercase tracking-wider font-semibold mr-1">
                  Strategy:
                </span>
                <select
                  value={selectedStrategy}
                  onChange={(e) => setSelectedStrategy(e.target.value)}
                  className="bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500"
                >
                  <option value="SHORT_STRADDLE">ATM Short Straddle (Sell Call + Put)</option>
                  <option value="LONG_STRADDLE">ATM Long Straddle (Buy Call + Put)</option>
                  <option value="SHORT_STRANGLE">OTM Short Strangle (±1% Offset)</option>
                </select>
              </div>
            </div>

            {/* Scorecard Stat Cards Grid */}
            {statsData && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <StatCard
                  label="Total Net P&L"
                  value={formatRupees(statsData.scorecard.total_net_pnl, true)}
                  subtitle={`Return: ${formatPercent(statsData.scorecard.total_return_pct)}`}
                  icon={Award}
                  highlight={statsData.scorecard.total_net_pnl >= 0}
                  danger={statsData.scorecard.total_net_pnl < 0}
                />

                <StatCard
                  label="Win Rate"
                  value={`${statsData.scorecard.win_rate_pct}%`}
                  subtitle={`${statsData.scorecard.win_days}W / ${statsData.scorecard.loss_days}L / ${statsData.scorecard.flat_days}F`}
                  icon={Percent}
                  highlight={statsData.scorecard.win_rate_pct > 60}
                />

                <StatCard
                  label="Profit Factor"
                  value={statsData.scorecard.profit_factor}
                  subtitle="Gains / Losses"
                  icon={Scale}
                  highlight={statsData.scorecard.profit_factor > 1.5}
                />

                <StatCard
                  label="Max 1-Day Loss"
                  value={formatRupees(statsData.scorecard.max_single_day_loss)}
                  subtitle="Worst tail shock"
                  icon={AlertTriangle}
                  danger={true}
                  tooltip="Crucial metric: largest single-day loss. Short volatility carries substantial negative gamma tail risk."
                />

                <StatCard
                  label="Max Drawdown"
                  value={`-${statsData.scorecard.max_drawdown_pct.toFixed(2)}%`}
                  subtitle={formatRupees(statsData.scorecard.max_drawdown_amount)}
                  icon={ShieldAlert}
                  danger={statsData.scorecard.max_drawdown_pct > 15}
                />

                <StatCard
                  label="Sharpe Ratio"
                  value={statsData.scorecard.sharpe_ratio.toFixed(2)}
                  subtitle={`Sortino: ${statsData.scorecard.sortino_ratio.toFixed(2)}`}
                  icon={Activity}
                  tooltip={statsData.scorecard.sharpe_disclaimer}
                />
              </div>
            )}

            {/* Flagship Calendar Heatmap */}
            {heatmapData && (
              <CalendarHeatmap
                data={heatmapData}
                currentYear={currentYear}
                currentMonth={currentMonth}
                onMonthChange={(y, m) => {
                  setCurrentYear(y);
                  setCurrentMonth(m);
                }}
                onSelectDay={handleSelectDay}
              />
            )}

            {/* Equity Curve & Underwater Drawdown */}
            {equityData && (
              <EquityCurve
                data={equityData.equity_curve}
                symbol={selectedSymbol}
                strategy={selectedStrategy}
                capitalAllocated={equityData.capital_allocated}
              />
            )}

            {/* Strategy Symmetry Explainer */}
            <StrategyCompare />
          </div>
        )}

        {/* Arbitrage Radar View */}
        {activeTab === 'arbitrage_radar' && (
          <div className="space-y-6">
            {/* Instrument Bar for Arbitrage */}
            <div className="glass-panel rounded-xl p-4 border border-slate-800 flex items-center space-x-2">
              <span className="text-xs font-mono text-slate-500 uppercase tracking-wider font-semibold mr-1">
                Radar Target:
              </span>
              {['NIFTY', 'BANKNIFTY', 'SENSEX'].map((sym) => (
                <button
                  key={sym}
                  onClick={() => setSelectedSymbol(sym)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    selectedSymbol === sym
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-900 text-slate-400 border border-slate-700 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>

            {/* Parity Scanner Table */}
            <ParityScanner
              data={parityData}
              hurdle={hurdleCost}
              onHurdleChange={setHurdleCost}
              onRefresh={loadArbitrageData}
              selectedSymbol={selectedSymbol}
            />

            {/* Cash-and-Carry Basis Tracker */}
            <BasisTracker data={basisData} />

            {/* Educational Explainer */}
            <ArbitrageEducation />
          </div>
        )}

        {/* Strategy Backtester View */}
        {activeTab === 'backtester' && (
          <div className="space-y-6">
            <BacktestForm onRunBacktest={handleRunBacktest} isLoading={isBacktesting} />
            {backtestResults && (
              <BacktestResults results={backtestResults} onSelectTrade={handleSelectDay} />
            )}
          </div>
        )}

        {/* Compliance & Methodology View */}
        {activeTab === 'compliance' && <RegulatoryCenter />}
      </main>

      {/* Trade Inspector Modal */}
      {selectedTrade && (
        <TradeModal trade={selectedTrade} onClose={() => setSelectedTrade(null)} />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080b12] py-4 text-center text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
          <span>QUANTINDEX INDIA © 2026 — Quantitative Options Analytics & Paper Trading Platform</span>
          <span className="text-slate-600">Built with Black-76, Python 3.12, FastAPI, React & Vite</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
