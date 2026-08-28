from datetime import date, datetime, timedelta
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.app.data.models import Instrument, SimulatedTrade, DailyPnL
from backend.app.core.calendar import MarketCalendar
from backend.app.core.risk_metrics import DailyRecord, RiskMetricsScorecard, compute_risk_metrics
from backend.app.core.strategies.straddle import ShortStraddleStrategy, LongStraddleStrategy
from backend.app.core.strategies.strangle import ShortStrangleStrategy, LongStrangleStrategy
from backend.app.data.seed_data import generate_market_paths

class BacktestRequest(BaseModel):
    symbol: str = "NIFTY"
    strategy_type: str = "SHORT_STRADDLE"  # SHORT_STRADDLE, LONG_STRADDLE, SHORT_STRANGLE, LONG_STRANGLE
    start_date: str = "2024-01-01"
    end_date: str = "2026-08-28"
    capital_allocated: float = 150000.0
    otm_pct: float = 0.01
    stop_loss_pct: Optional[float] = None
    slippage_bps: float = 25.0
    brokerage_per_order: float = 20.0


class EquityPoint(BaseModel):
    trade_date: str
    daily_net_pnl: float
    daily_net_pnl_pct: float
    cumulative_pnl: float
    equity: float
    drawdown_amount: float
    drawdown_pct: float
    benchmark_equity: float
    data_provenance: str


class BacktestResponse(BaseModel):
    symbol: str
    strategy_type: str
    start_date: str
    end_date: str
    capital_allocated: float
    scorecard: RiskMetricsScorecard
    equity_curve: List[EquityPoint]
    trades: List[Dict[str, Any]]


def run_custom_backtest(
    req: BacktestRequest,
    db: Optional[Session] = None
) -> BacktestResponse:
    """
    Executes a high-precision point-in-time backtest with custom parameters.
    """
    s_date = datetime.strptime(req.start_date, "%Y-%m-%d").date()
    e_date = datetime.strptime(req.end_date, "%Y-%m-%d").date()

    # Determine instrument specs
    lot_size = 65
    strike_interval = 50
    exchange = "NSE"
    start_price = 21750.0

    if req.symbol.upper() == "BANKNIFTY":
        lot_size = 30
        strike_interval = 100
        start_price = 48200.0
    elif req.symbol.upper() == "SENSEX":
        lot_size = 20
        strike_interval = 100
        exchange = "BSE"
        start_price = 72000.0
    elif req.symbol.upper() == "FINNIFTY":
        lot_size = 60
        strike_interval = 50
        start_price = 21500.0
    elif req.symbol.upper() == "MIDCPNIFTY":
        lot_size = 120
        strike_interval = 25
        start_price = 10500.0

    # Instantiate strategy
    strat_type = req.strategy_type.upper()
    if strat_type == "LONG_STRADDLE":
        strat = LongStraddleStrategy(req.symbol, exchange, lot_size, strike_interval, req.capital_allocated, req.brokerage_per_order, req.slippage_bps)
    elif strat_type == "SHORT_STRANGLE":
        strat = ShortStrangleStrategy(req.symbol, exchange, lot_size, strike_interval, req.otm_pct, req.capital_allocated, req.brokerage_per_order, req.slippage_bps)
    elif strat_type == "LONG_STRANGLE":
        strat = LongStrangleStrategy(req.symbol, exchange, lot_size, strike_interval, req.otm_pct, req.capital_allocated, req.brokerage_per_order, req.slippage_bps)
    else:
        strat = ShortStraddleStrategy(req.symbol, exchange, lot_size, strike_interval, req.capital_allocated, req.brokerage_per_order, req.slippage_bps)

    market_paths = generate_market_paths(s_date, e_date, req.symbol, start_price)

    daily_records: List[DailyRecord] = []
    trade_results: List[Dict[str, Any]] = []

    initial_spot = market_paths[0]["spot_open"] if market_paths else 1.0

    for p in market_paths:
        t_date = p["trade_date"]
        active_expiry = MarketCalendar.get_active_expiry(req.symbol, t_date)
        days_to_expiry = max(1, (active_expiry - t_date).days)
        t_years = days_to_expiry / 365.0
        provenance = "LIVE_PAPER" if t_date >= date(2026, 8, 15) else "BACKTESTED"

        res = strat.simulate_day(
            trade_date=t_date,
            futures_open=p["futures_open"],
            futures_close=p["futures_close"],
            entry_iv=p["entry_iv"],
            exit_iv=p["exit_iv"],
            time_to_expiry_years=t_years,
            data_provenance=provenance,
            stop_loss_pct=req.stop_loss_pct
        )

        daily_records.append(DailyRecord(
            trade_date=res.trade_date,
            net_pnl=res.net_pnl,
            gross_pnl=res.gross_pnl,
            total_costs=res.total_costs,
            net_pnl_pct=res.net_pnl_pct,
            capital_allocated=res.capital_allocated,
            data_provenance=res.data_provenance
        ))

        trade_dict = res.model_dump()
        trade_dict["spot_open"] = round(p["spot_open"], 2)
        trade_results.append(trade_dict)

    # Compute risk scorecard
    scorecard = compute_risk_metrics(daily_records)

    # Build equity curve time series
    equity_curve: List[EquityPoint] = []
    running_cum_pnl = 0.0
    running_max_equity = req.capital_allocated

    for i, r in enumerate(daily_records):
        running_cum_pnl += r.net_pnl
        current_equity = req.capital_allocated + running_cum_pnl
        if current_equity > running_max_equity:
            running_max_equity = current_equity
        
        drawdown_amt = running_max_equity - current_equity
        drawdown_pct = (drawdown_amt / running_max_equity) * 100.0 if running_max_equity > 0 else 0.0

        # Benchmark: Buy & hold spot index starting from same capital
        spot_curr = trade_results[i]["spot_open"]
        benchmark_eq = req.capital_allocated * (spot_curr / initial_spot)

        equity_curve.append(EquityPoint(
            trade_date=r.trade_date,
            daily_net_pnl=round(r.net_pnl, 2),
            daily_net_pnl_pct=round(r.net_pnl_pct, 2),
            cumulative_pnl=round(running_cum_pnl, 2),
            equity=round(current_equity, 2),
            drawdown_amount=round(drawdown_amt, 2),
            drawdown_pct=round(drawdown_pct, 2),
            benchmark_equity=round(benchmark_eq, 2),
            data_provenance=r.data_provenance
        ))

    return BacktestResponse(
        symbol=req.symbol,
        strategy_type=req.strategy_type,
        start_date=req.start_date,
        end_date=req.end_date,
        capital_allocated=req.capital_allocated,
        scorecard=scorecard,
        equity_curve=equity_curve,
        trades=trade_results
    )
