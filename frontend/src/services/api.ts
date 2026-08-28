import {
  Instrument,
  HeatmapMonthResponse,
  HeatmapYearResponse,
  TradeDetail,
  EquityCurveResponse,
  StatsResponse,
  ParityScanResponse,
  BasisHistoryResponse,
  ArbitrageSignalItem,
  BacktestParams,
  BacktestResponse,
  LiveStatus,
  ComplianceData
} from '../types';

const API_BASE = '/api';

export const api = {
  async getInstruments(): Promise<Instrument[]> {
    const res = await fetch(`${API_BASE}/instruments`);
    if (!res.ok) throw new Error('Failed to fetch instruments');
    return res.json();
  },

  async getMonthHeatmap(symbol: string, year: number, month: number, strategy: string = 'SHORT_STRADDLE'): Promise<HeatmapMonthResponse> {
    const res = await fetch(`${API_BASE}/heatmap/${symbol}/${year}/${month}?strategy=${strategy}`);
    if (!res.ok) throw new Error(`Failed to fetch heatmap for ${symbol} ${year}/${month}`);
    return res.json();
  },

  async getYearHeatmap(symbol: string, year: number, strategy: string = 'SHORT_STRADDLE'): Promise<HeatmapYearResponse> {
    const res = await fetch(`${API_BASE}/heatmap/${symbol}/${year}?strategy=${strategy}`);
    if (!res.ok) throw new Error(`Failed to fetch year heatmap for ${symbol} ${year}`);
    return res.json();
  },

  async getTradeDetail(symbol: string, dateStr: string, strategy: string = 'SHORT_STRADDLE'): Promise<TradeDetail> {
    const res = await fetch(`${API_BASE}/trades/${symbol}/${dateStr}?strategy=${strategy}`);
    if (!res.ok) throw new Error(`Failed to fetch trade detail for ${symbol} on ${dateStr}`);
    return res.json();
  },

  async getEquityCurve(symbol: string, strategy: string = 'SHORT_STRADDLE', startDate?: string, endDate?: string): Promise<EquityCurveResponse> {
    let url = `${API_BASE}/equity-curve/${symbol}?strategy=${strategy}`;
    if (startDate) url += `&start_date=${startDate}`;
    if (endDate) url += `&end_date=${endDate}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch equity curve for ${symbol}`);
    return res.json();
  },

  async getStats(symbol: string, strategy: string = 'SHORT_STRADDLE', startDate?: string, endDate?: string): Promise<StatsResponse> {
    let url = `${API_BASE}/stats/${symbol}?strategy=${strategy}`;
    if (startDate) url += `&start_date=${startDate}`;
    if (endDate) url += `&end_date=${endDate}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch stats for ${symbol}`);
    return res.json();
  },

  async getParityScan(symbol: string, hurdle: number = 2.0): Promise<ParityScanResponse> {
    const res = await fetch(`${API_BASE}/arbitrage/parity/${symbol}?hurdle=${hurdle}`);
    if (!res.ok) throw new Error(`Failed to fetch parity scan for ${symbol}`);
    return res.json();
  },

  async getBasisHistory(symbol: string, days: number = 60): Promise<BasisHistoryResponse> {
    const res = await fetch(`${API_BASE}/arbitrage/basis/${symbol}?days=${days}`);
    if (!res.ok) throw new Error(`Failed to fetch basis history for ${symbol}`);
    return res.json();
  },

  async getArbitrageSignals(limit: number = 20): Promise<ArbitrageSignalItem[]> {
    const res = await fetch(`${API_BASE}/arbitrage/signals?limit=${limit}`);
    if (!res.ok) throw new Error('Failed to fetch arbitrage signals');
    return res.json();
  },

  async runBacktest(params: BacktestParams): Promise<BacktestResponse> {
    const res = await fetch(`${API_BASE}/backtest/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Backtest failed' }));
      throw new Error(err.detail || 'Backtest failed');
    }
    return res.json();
  },

  async getLiveStatus(): Promise<LiveStatus> {
    const res = await fetch(`${API_BASE}/live/status`);
    if (!res.ok) throw new Error('Failed to fetch live status');
    return res.json();
  },

  async triggerLiveTick(deltaMove: number = 0.0): Promise<LiveStatus> {
    const res = await fetch(`${API_BASE}/live/tick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta_move: deltaMove }),
    });
    if (!res.ok) throw new Error('Failed to trigger live tick');
    return res.json();
  },

  async getComplianceDisclosures(): Promise<ComplianceData> {
    const res = await fetch(`${API_BASE}/compliance/disclosures`);
    if (!res.ok) throw new Error('Failed to fetch compliance disclosures');
    return res.json();
  }
};
