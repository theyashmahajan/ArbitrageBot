import json
import math
from datetime import date, datetime, timedelta
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.data.database import get_db
from backend.app.data.models import Instrument, ArbitrageSignal
from backend.app.core.strategies.arbitrage import scan_put_call_parity, compute_cash_and_carry_basis
from backend.app.engine.simulation_engine import live_simulator

router = APIRouter(prefix="/api/arbitrage", tags=["Arbitrage Radar"])

@router.get("/parity/{symbol}")
def get_parity_scan(
    symbol: str,
    hurdle: float = Query(2.0, description="Transaction cost hurdle per unit (₹)"),
    db: Session = Depends(get_db)
):
    """
    Scan the active option chain for Put-Call Parity mispricings (Conversion / Reversal Arbitrage).
    """
    sym = symbol.upper()
    inst = db.query(Instrument).filter(Instrument.symbol == sym).first()
    if not inst:
        raise HTTPException(status_code=404, detail=f"Instrument {sym} not found")

    # Current reference prices
    if sym == "NIFTY":
        futures_price = live_simulator.futures_ltp
        spot_price = live_simulator.spot_ltp
    elif sym == "BANKNIFTY":
        futures_price = 53450.0
        spot_price = 53320.0
    elif sym == "SENSEX":
        futures_price = 82400.0
        spot_price = 82210.0
    else:
        futures_price = 24500.0
        spot_price = 24420.0

    res = scan_put_call_parity(
        symbol=sym,
        exchange=inst.exchange,
        futures_price=futures_price,
        spot_price=spot_price,
        strike_interval=inst.strike_interval,
        days_to_expiry=6,
        hurdle_cost_per_unit=hurdle,
        market_noise_stdev=0.6
    )

    return res.model_dump()


@router.get("/basis/{symbol}")
def get_basis_history(
    symbol: str,
    days: int = Query(60, description="Number of historical days for basis tracking"),
    db: Session = Depends(get_db)
):
    """
    Retrieve Cash-and-Carry basis time series comparing Spot vs Futures vs Fair Theoretical Futures.
    """
    sym = symbol.upper()
    inst = db.query(Instrument).filter(Instrument.symbol == sym).first()
    if not inst:
        raise HTTPException(status_code=404, detail=f"Instrument {sym} not found")

    base_spot = 24200.0 if sym == "NIFTY" else (52500.0 if sym == "BANKNIFTY" else 80000.0)
    basis_series = []
    end_d = date.today()

    for i in range(days, -1, -1):
        d = end_d - timedelta(days=i)
        if d.weekday() >= 5:
            continue
        
        # Spot evolution
        spot = base_spot * (1.0 + (days - i) * 0.0005 + (math.sin(i * 0.3) * 0.004))
        # Days to expiry in current monthly cycle (approx 1 to 28 days)
        days_to_exp = max(1, 28 - (i % 28))
        
        # Actual market futures price embeds market basis plus micro-imbalance
        fair_fut = spot * math.exp((0.065 - 0.012) * (days_to_exp / 365.0))
        noise_basis = math.cos(i * 0.5) * (spot * 0.0008)
        market_fut = fair_fut + noise_basis

        dp = compute_cash_and_carry_basis(
            spot_price=spot,
            futures_price=market_fut,
            days_to_expiry=days_to_exp,
            date_str=d.isoformat()
        )
        basis_series.append(dp.model_dump())

    return {
        "symbol": sym,
        "exchange": inst.exchange,
        "count": len(basis_series),
        "history": basis_series
    }


@router.get("/signals")
def get_recent_arbitrage_signals(
    limit: int = Query(20, description="Max signals to return"),
    db: Session = Depends(get_db)
):
    """
    List recently detected parity or basis arbitrage opportunities.
    """
    signals = (
        db.query(ArbitrageSignal)
        .order_by(ArbitrageSignal.detected_at.desc())
        .limit(limit)
        .all()
    )

    return [
        {
            "id": s.id,
            "symbol": s.symbol,
            "detected_at": s.detected_at.isoformat(),
            "signal_type": s.signal_type,
            "strike": s.strike,
            "theoretical_value": s.theoretical_value,
            "observed_value": s.observed_value,
            "deviation": s.deviation,
            "net_profit_potential": s.net_profit_potential,
            "details": json.loads(s.details_json) if s.details_json else {}
        }
        for s in signals
    ]
