export interface Instrument {
  symbol: string;
  name: string;
  exchange: string;
  lot_size: number;
  strike_interval: number;
  weekly_expiry: boolean;
  expiry_weekday: string;
}

export type DataProvenance = 'LIVE_PAPER' | 'BACKTESTED';

export interface HeatmapDay {
  date: string;
  day: number;
  weekday: number;
  weekday_name: string;
  is_trading_day: boolean;
  holiday_reason: string | null;
  has_trade: boolean;
  data_provenance: DataProvenance | null;
  net_pnl: number;
  net_pnl_pct: number;
  gross_pnl: number;
  total_costs: number;
  color_bucket: 'deep_loss' | 'small_loss' | 'flat' | 'small_gain' | 'deep_gain' | 'non_trading' | 'no_data';
}

export interface MonthSummary {
  trade_count: number;
  win_days: number;
  loss_days: number;
  flat_days: number;
  win_rate_pct: number;
  total_net_pnl: number;
  total_gross_pnl: number;
  total_costs: number;
  best_day_pnl: number;
  worst_day_pnl: number;
}

export interface HeatmapMonthResponse {
  symbol: string;
  strategy: string;
  year: number;
  month: number;
  month_name: string;
  summary: MonthSummary;
  days: HeatmapDay[];
}

export interface MonthYearSummary {
  month: number;
  month_name: string;
  trade_count: number;
  win_days: number;
  loss_days: number;
  win_rate_pct: number;
  net_pnl: number;
}

export interface HeatmapYearResponse {
  symbol: string;
  strategy: string;
  year: number;
  year_net_pnl: number;
  total_trades: number;
  year_win_rate_pct: number;
  months: MonthYearSummary[];
}

export interface PayoffPoint {
  spot_price: number;
  pnl: number;
}

export interface PayoffData {
  points: PayoffPoint[];
  lower_breakeven: number;
  upper_breakeven: number;
  max_profit: number | string;
  max_loss: number | string;
  entry_credit_per_unit: number;
  entry_credit_total: number;
}

export interface CostBreakdown {
  brokerage: number;
  stt: number;
  exchange_charges: number;
  sebi_charges: number;
  stamp_duty: number;
  gst: number;
  slippage: number;
  total_costs: number;
}

export interface GreeksData {
  delta?: number;
  net_delta?: number;
  gamma?: number;
  theta_daily_rupees?: number;
  vega?: number;
  iv?: number;
  call_entry?: number;
  put_entry?: number;
}

export interface TradeDetail {
  id: string;
  symbol: string;
  exchange: string;
  trade_date: string;
  strategy_type: string;
  strike_call: number;
  strike_put: number;
  lot_size: number;
  quantity: number;
  entry: {
    time: string;
    call_price: number;
    put_price: number;
    combined_premium: number;
    futures_price: number;
  };
  exit: {
    time: string;
    call_price: number;
    put_price: number;
    combined_premium: number;
    futures_price: number;
  };
  pnl: {
    gross_pnl: number;
    total_costs: number;
    net_pnl: number;
    net_pnl_pct: number;
    capital_allocated: number;
    cost_breakdown: CostBreakdown;
  };
  greeks: GreeksData;
  payoff: PayoffData;
  data_provenance: DataProvenance;
  disclaimer: string;
}

export interface EquityPoint {
  trade_date: string;
  net_pnl: number;
  net_pnl_pct: number;
  cumulative_pnl: number;
  equity: number;
  drawdown_amount: number;
  drawdown_pct: number;
  benchmark_equity: number;
  data_provenance: DataProvenance;
}

export interface EquityCurveResponse {
  symbol: string;
  strategy: string;
  capital_allocated: number;
  total_points: number;
  equity_curve: EquityPoint[];
}

export interface RiskScorecard {
  total_trades: number;
  win_days: number;
  loss_days: number;
  flat_days: number;
  win_rate_pct: number;
  total_gross_pnl: number;
  total_costs: number;
  total_net_pnl: number;
  total_return_pct: number;
  avg_win: number;
  avg_loss: number;
  profit_factor: number;
  max_single_day_gain: number;
  max_single_day_loss: number;
  max_drawdown_amount: number;
  max_drawdown_pct: number;
  tail_ratio: number;
  sharpe_ratio: number;
  sortino_ratio: number;
  calmar_ratio: number;
  annualized_return_pct: number;
  sharpe_disclaimer: string;
}

export interface StatsResponse {
  symbol: string;
  strategy: string;
  scorecard: RiskScorecard;
}

export interface ParityStrike {
  strike: number;
  call_ltp: number;
  put_ltp: number;
  futures_price: number;
  observed_spread: number;
  theoretical_spread: number;
  deviation: number;
  deviation_pct: number;
  arbitrage_detected: boolean;
  arbitrage_type: 'CONVERSION' | 'REVERSAL' | null;
  estimated_net_profit: number;
  call_iv: number;
  put_iv: number;
}

export interface ParityScanResponse {
  symbol: string;
  exchange: string;
  futures_price: number;
  spot_price: number;
  time_to_expiry_days: number;
  risk_free_rate: number;
  hurdle_cost_per_unit: number;
  strikes: ParityStrike[];
  total_opportunities_found: number;
}

export interface BasisDataPoint {
  date_str: string;
  spot_price: number;
  futures_price: number;
  fair_futures_price: number;
  observed_basis: number;
  fair_basis: number;
  basis_deviation: number;
  annualized_basis_yield_pct: number;
  arbitrage_window_open: boolean;
}

export interface BasisHistoryResponse {
  symbol: string;
  exchange: string;
  count: number;
  history: BasisDataPoint[];
}

export interface ArbitrageSignalItem {
  id: string;
  symbol: string;
  detected_at: string;
  signal_type: string;
  strike: number | null;
  theoretical_value: number;
  observed_value: number;
  deviation: number;
  net_profit_potential: number;
  details: Record<string, any>;
}

export interface BacktestParams {
  symbol: string;
  strategy_type: string;
  start_date: string;
  end_date: string;
  capital_allocated: number;
  otm_pct?: number;
  stop_loss_pct?: number | null;
  slippage_bps?: number;
  brokerage_per_order?: number;
}

export interface BacktestResponse {
  symbol: string;
  strategy_type: string;
  start_date: string;
  end_date: string;
  capital_allocated: number;
  scorecard: RiskScorecard;
  equity_curve: EquityPoint[];
  trades: any[];
}

export interface LiveStatus {
  is_market_open: boolean;
  simulated_time: string;
  symbol: string;
  spot_ltp: number;
  futures_ltp: number;
  atm_strike: number;
  strategy: string;
  entry_time: string;
  entry_call_price: number;
  entry_put_price: number;
  entry_combined_premium: number;
  current_call_ltp: number;
  current_put_ltp: number;
  current_combined_premium: number;
  gross_mtm: number;
  estimated_costs: number;
  net_mtm: number;
  net_mtm_pct: number;
  capital_allocated: number;
  data_provenance: DataProvenance;
  status: string;
}

export interface ComplianceData {
  platform_nature: string;
  standing_disclaimer: string;
  past_performance_notice: string;
  provenance_policy: {
    LIVE_PAPER: string;
    BACKTESTED: string;
    rule: string;
  };
  sebi_retail_fo_study: {
    headline: string;
    statistic: string;
    aggregate_loss_3yr: string;
    options_share: string;
    key_takeaway: string;
  };
  pricing_methodology: {
    model: string;
    cost_schedule: string;
  };
}
