from datetime import date, datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.data.database import get_db
from backend.app.data.models import Instrument, SimulatedTrade, DailyPnL
from backend.app.core.risk_metrics import DailyRecord, compute_risk_metrics

router = APIRouter(prefix="/api", tags=["Analytics & Instruments"])

@router.get("/instruments")
def list_instruments(db: Session = Depends(get_db)):
    """
    List all supported Indian benchmark indices and their contract specifications.
    """
    instruments = db.query(Instrument).filter(Instrument.is_active == True).all()
    return [
        {
            "symbol": inst.symbol,
            "name": inst.name,
            "exchange": inst.exchange,
            "lot_size": inst.lot_size,
            "strike_interval": inst.strike_interval,
            "weekly_expiry": inst.weekly_expiry,
            "expiry_weekday": inst.expiry_weekday
        }
        for inst in instruments
    ]


@router.get("/equity-curve/{symbol}")
def get_equity_curve(
    symbol: str,
    strategy: str = Query("SHORT_STRADDLE", description="Strategy type"),
    start_date: Optional[str] = Query(None, description="Start date filter YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="End date filter YYYY-MM-DD"),
    db: Session = Depends(get_db)
):
    """
    Retrieve cumulative equity curve and underwater drawdown time series.
    """
    sym = symbol.upper()
    strat = strategy.upper()

    query = (
        db.query(DailyPnL, SimulatedTrade.entry_futures_price)
        .join(SimulatedTrade, DailyPnL.trade_id == SimulatedTrade.id)
        .filter(DailyPnL.symbol == sym, DailyPnL.strategy_type == strat)
        .order_by(DailyPnL.trade_date.asc())
    )

    if start_date:
        query = query.filter(DailyPnL.trade_date >= datetime.strptime(start_date, "%Y-%m-%d").date())
    if end_date:
        query = query.filter(DailyPnL.trade_date <= datetime.strptime(end_date, "%Y-%m-%d").date())

    results = query.all()

    if not results:
        return {"symbol": sym, "strategy": strat, "equity_curve": []}

    capital = results[0][0].capital_allocated if results[0][0].capital_allocated > 0 else 150000.0
    initial_futures = results[0][1] if results[0][1] > 0 else 1.0

    equity_points = []
    cum_pnl = 0.0
    running_max_equity = capital

    for pnl, fut_price in results:
        cum_pnl += pnl.net_pnl
        current_equity = capital + cum_pnl
        if current_equity > running_max_equity:
            running_max_equity = current_equity

        drawdown_amt = running_max_equity - current_equity
        drawdown_pct = (drawdown_amt / running_max_equity) * 100.0 if running_max_equity > 0 else 0.0
        benchmark_eq = capital * (fut_price / initial_futures)

        equity_points.append({
            "trade_date": pnl.trade_date.isoformat(),
            "net_pnl": round(pnl.net_pnl, 2),
            "net_pnl_pct": round(pnl.net_pnl_pct, 2),
            "cumulative_pnl": round(cum_pnl, 2),
            "equity": round(current_equity, 2),
            "drawdown_amount": round(drawdown_amt, 2),
            "drawdown_pct": round(drawdown_pct, 2),
            "benchmark_equity": round(benchmark_eq, 2),
            "data_provenance": pnl.data_provenance
        })

    return {
        "symbol": sym,
        "strategy": strat,
        "capital_allocated": capital,
        "total_points": len(equity_points),
        "equity_curve": equity_points
    }


@router.get("/stats/{symbol}")
def get_strategy_scorecard(
    symbol: str,
    strategy: str = Query("SHORT_STRADDLE", description="Strategy type"),
    start_date: Optional[str] = Query(None, description="Start date filter YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="End date filter YYYY-MM-DD"),
    db: Session = Depends(get_db)
):
    """
    Compute comprehensive quantitative risk and performance scorecard.
    """
    sym = symbol.upper()
    strat = strategy.upper()

    query = (
        db.query(DailyPnL)
        .filter(DailyPnL.symbol == sym, DailyPnL.strategy_type == strat)
        .order_by(DailyPnL.trade_date.asc())
    )

    if start_date:
        query = query.filter(DailyPnL.trade_date >= datetime.strptime(start_date, "%Y-%m-%d").date())
    if end_date:
        query = query.filter(DailyPnL.trade_date <= datetime.strptime(end_date, "%Y-%m-%d").date())

    pnls = query.all()

    daily_records = [
        DailyRecord(
            trade_date=p.trade_date.isoformat(),
            net_pnl=p.net_pnl,
            gross_pnl=p.gross_pnl,
            total_costs=p.total_costs,
            net_pnl_pct=p.net_pnl_pct,
            capital_allocated=p.capital_allocated,
            data_provenance=p.data_provenance
        )
        for p in pnls
    ]

    scorecard = compute_risk_metrics(daily_records)
    return {
        "symbol": sym,
        "strategy": strat,
        "scorecard": scorecard.model_dump()
    }
