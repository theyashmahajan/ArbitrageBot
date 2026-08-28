import json
from datetime import date, datetime
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.data.database import get_db
from backend.app.data.models import SimulatedTrade, DailyPnL, Instrument

router = APIRouter(prefix="/api/trades", tags=["Trades"])

def generate_payoff_curve(
    strategy_type: str,
    strike_call: float,
    strike_put: float,
    entry_call_price: float,
    entry_put_price: float,
    lot_size: int = 65,
    num_points: int = 40
) -> Dict[str, Any]:
    """
    Generate payoff curve points across a range of spot prices at expiry.
    """
    combined_entry = entry_call_price + entry_put_price
    atm_strike = (strike_call + strike_put) / 2.0
    range_span = combined_entry * 2.8
    
    spot_min = max(0.0, atm_strike - range_span)
    spot_max = atm_strike + range_span
    step = (spot_max - spot_min) / float(num_points)

    points = []
    is_short = "SHORT" in strategy_type.upper()

    for i in range(num_points + 1):
        spot = spot_min + i * step
        
        # Payoff at expiry
        # Call payoff: max(0, spot - strike_call)
        # Put payoff: max(0, strike_put - spot)
        call_payoff = max(0.0, spot - strike_call)
        put_payoff = max(0.0, strike_put - spot)

        if is_short:
            # Short Straddle/Strangle: Credit collected - Exercise values
            gross = (combined_entry - (call_payoff + put_payoff)) * lot_size
        else:
            # Long Straddle/Strangle: Exercise values - Debit paid
            gross = ((call_payoff + put_payoff) - combined_entry) * lot_size

        points.append({
            "spot_price": round(spot, 2),
            "pnl": round(gross, 2)
        })

    # Breakeven points
    if strike_call == strike_put: # Straddle
        lower_be = round(atm_strike - combined_entry, 2)
        upper_be = round(atm_strike + combined_entry, 2)
    else: # Strangle
        lower_be = round(strike_put - combined_entry, 2)
        upper_be = round(strike_call + combined_entry, 2)

    max_profit = round(combined_entry * lot_size, 2) if is_short else "Unlimited"
    max_loss = "Unlimited" if is_short else round(-combined_entry * lot_size, 2)

    return {
        "points": points,
        "lower_breakeven": lower_be,
        "upper_breakeven": upper_be,
        "max_profit": max_profit,
        "max_loss": max_loss,
        "entry_credit_per_unit": round(combined_entry, 2),
        "entry_credit_total": round(combined_entry * lot_size, 2)
    }


@router.get("/{symbol}/{date_str}")
def get_trade_detail(
    symbol: str,
    date_str: str,
    strategy: str = Query("SHORT_STRADDLE", description="Strategy type"),
    db: Session = Depends(get_db)
):
    """
    Retrieve comprehensive trade details for a specific day including 
    entry/exit prices, Greeks, itemized costs, and payoff diagram data.
    """
    sym = symbol.upper()
    strat = strategy.upper()
    try:
        t_date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format, expected YYYY-MM-DD")

    trade = (
        db.query(SimulatedTrade)
        .filter(
            SimulatedTrade.symbol == sym,
            SimulatedTrade.strategy_type == strat,
            SimulatedTrade.trade_date == t_date
        )
        .first()
    )

    if not trade:
        raise HTTPException(status_code=404, detail=f"No trade record found for {sym} on {date_str} ({strat})")

    pnl = trade.pnl

    greeks = json.loads(pnl.greeks_json) if (pnl and pnl.greeks_json) else {}
    costs = json.loads(pnl.cost_breakdown_json) if (pnl and pnl.cost_breakdown_json) else {
        "brokerage": pnl.brokerage if pnl else 80.0,
        "stt": pnl.stt if pnl else 0.0,
        "exchange_charges": pnl.exchange_charges if pnl else 0.0,
        "sebi_charges": pnl.sebi_charges if pnl else 0.0,
        "stamp_duty": pnl.stamp_duty if pnl else 0.0,
        "gst": pnl.gst if pnl else 0.0,
        "slippage": pnl.slippage if pnl else 0.0,
        "total_costs": pnl.total_costs if pnl else 0.0
    }

    payoff = generate_payoff_curve(
        strategy_type=strat,
        strike_call=trade.strike_call,
        strike_put=trade.strike_put,
        entry_call_price=trade.entry_call_price,
        entry_put_price=trade.entry_put_price,
        lot_size=trade.lot_size
    )

    return {
        "id": trade.id,
        "symbol": trade.symbol,
        "exchange": trade.exchange,
        "trade_date": trade.trade_date.isoformat(),
        "strategy_type": trade.strategy_type,
        "strike_call": trade.strike_call,
        "strike_put": trade.strike_put,
        "lot_size": trade.lot_size,
        "quantity": trade.quantity,
        "entry": {
            "time": trade.entry_time,
            "call_price": trade.entry_call_price,
            "put_price": trade.entry_put_price,
            "combined_premium": round(trade.entry_call_price + trade.entry_put_price, 2),
            "futures_price": trade.entry_futures_price,
        },
        "exit": {
            "time": trade.exit_time,
            "call_price": trade.exit_call_price,
            "put_price": trade.exit_put_price,
            "combined_premium": round(trade.exit_call_price + trade.exit_put_price, 2),
            "futures_price": trade.exit_futures_price,
        },
        "pnl": {
            "gross_pnl": round(pnl.gross_pnl, 2) if pnl else 0.0,
            "total_costs": round(pnl.total_costs, 2) if pnl else 0.0,
            "net_pnl": round(pnl.net_pnl, 2) if pnl else 0.0,
            "net_pnl_pct": round(pnl.net_pnl_pct, 2) if pnl else 0.0,
            "capital_allocated": pnl.capital_allocated if pnl else 150000.0,
            "cost_breakdown": costs
        },
        "greeks": greeks,
        "payoff": payoff,
        "data_provenance": trade.data_provenance,
        "disclaimer": "Simulated Paper Trading record. Past simulated performance does not guarantee future results."
    }
