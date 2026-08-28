import calendar
from datetime import date, datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from backend.app.data.database import get_db
from backend.app.data.models import SimulatedTrade, DailyPnL, Instrument
from backend.app.core.calendar import MarketCalendar

router = APIRouter(prefix="/api/heatmap", tags=["Heatmap"])

def get_color_bucket(pnl_pct: float) -> str:
    """
    Classify PnL % into color buckets:
    - deep_loss: < -1.5%
    - small_loss: -1.5% to < 0%
    - flat: 0%
    - small_gain: > 0% to 1.0%
    - deep_gain: > 1.0%
    """
    if pnl_pct < -1.5:
        return "deep_loss"
    elif pnl_pct < 0.0:
        return "small_loss"
    elif pnl_pct == 0.0:
        return "flat"
    elif pnl_pct <= 1.0:
        return "small_gain"
    else:
        return "deep_gain"


@router.get("/{symbol}/{year}/{month}")
def get_month_heatmap(
    symbol: str,
    year: int,
    month: int,
    strategy: str = Query("SHORT_STRADDLE", description="Strategy type"),
    db: Session = Depends(get_db)
):
    """
    Retrieve monthly calendar heatmap data matrix for the specified instrument and strategy.
    """
    sym = symbol.upper()
    strat = strategy.upper()

    # Query all trades in this month
    start_d = date(year, month, 1)
    num_days = calendar.monthrange(year, month)[1]
    end_d = date(year, month, num_days)

    trades = (
        db.query(DailyPnL)
        .filter(
            DailyPnL.symbol == sym,
            DailyPnL.strategy_type == strat,
            DailyPnL.trade_date >= start_d,
            DailyPnL.trade_date <= end_d
        )
        .all()
    )

    trade_map = {t.trade_date: t for t in trades}

    # Build calendar matrix with weekday positioning (Mon=0, Tue=1, Wed=2, Thu=3, Fri=4)
    days_data = []
    total_net_pnl = 0.0
    total_gross_pnl = 0.0
    total_costs = 0.0
    win_days = 0
    loss_days = 0
    flat_days = 0
    trade_count = 0
    gains = []
    losses = []

    for day_num in range(1, num_days + 1):
        curr_d = date(year, month, day_num)
        weekday = curr_d.weekday()
        is_trading = MarketCalendar.is_trading_day(curr_d)
        holiday_reason = MarketCalendar.get_holiday_reason(curr_d)

        trade = trade_map.get(curr_d)
        cell: Dict[str, Any] = {
            "date": curr_d.isoformat(),
            "day": day_num,
            "weekday": weekday,
            "weekday_name": curr_d.strftime("%a"),
            "is_trading_day": is_trading,
            "holiday_reason": holiday_reason,
            "has_trade": trade is not None,
            "data_provenance": trade.data_provenance if trade else None,
            "net_pnl": round(trade.net_pnl, 2) if trade else 0.0,
            "net_pnl_pct": round(trade.net_pnl_pct, 2) if trade else 0.0,
            "gross_pnl": round(trade.gross_pnl, 2) if trade else 0.0,
            "total_costs": round(trade.total_costs, 2) if trade else 0.0,
            "color_bucket": get_color_bucket(trade.net_pnl_pct) if trade else ("non_trading" if not is_trading else "no_data")
        }

        if trade:
            trade_count += 1
            total_net_pnl += trade.net_pnl
            total_gross_pnl += trade.gross_pnl
            total_costs += trade.total_costs
            if trade.net_pnl > 0:
                win_days += 1
                gains.append(trade.net_pnl)
            elif trade.net_pnl < 0:
                loss_days += 1
                losses.append(trade.net_pnl)
            else:
                flat_days += 1

        days_data.append(cell)

    win_rate = round((win_days / trade_count) * 100.0, 2) if trade_count > 0 else 0.0
    best_day = round(max(gains), 2) if gains else 0.0
    worst_day = round(min(losses), 2) if losses else 0.0

    return {
        "symbol": sym,
        "strategy": strat,
        "year": year,
        "month": month,
        "month_name": calendar.month_name[month],
        "summary": {
            "trade_count": trade_count,
            "win_days": win_days,
            "loss_days": loss_days,
            "flat_days": flat_days,
            "win_rate_pct": win_rate,
            "total_net_pnl": round(total_net_pnl, 2),
            "total_gross_pnl": round(total_gross_pnl, 2),
            "total_costs": round(total_costs, 2),
            "best_day_pnl": best_day,
            "worst_day_pnl": worst_day,
        },
        "days": days_data
    }


@router.get("/{symbol}/{year}")
def get_year_heatmap_summary(
    symbol: str,
    year: int,
    strategy: str = Query("SHORT_STRADDLE", description="Strategy type"),
    db: Session = Depends(get_db)
):
    """
    Retrieve full 12-month summary for the year.
    """
    sym = symbol.upper()
    strat = strategy.upper()

    start_d = date(year, 1, 1)
    end_d = date(year, 12, 31)

    trades = (
        db.query(DailyPnL)
        .filter(
            DailyPnL.symbol == sym,
            DailyPnL.strategy_type == strat,
            DailyPnL.trade_date >= start_d,
            DailyPnL.trade_date <= end_d
        )
        .all()
    )

    months_summary = []
    for m in range(1, 13):
        m_trades = [t for t in trades if t.trade_date.month == m]
        m_net = sum(t.net_pnl for t in m_trades)
        m_wins = sum(1 for t in m_trades if t.net_pnl > 0)
        m_losses = sum(1 for t in m_trades if t.net_pnl < 0)
        t_count = len(m_trades)
        win_rate = round((m_wins / t_count) * 100.0, 1) if t_count > 0 else 0.0

        months_summary.append({
            "month": m,
            "month_name": calendar.month_abbr[m],
            "trade_count": t_count,
            "win_days": m_wins,
            "loss_days": m_losses,
            "win_rate_pct": win_rate,
            "net_pnl": round(m_net, 2)
        })

    year_net = sum(t.net_pnl for t in trades)
    year_wins = sum(1 for t in trades if t.net_pnl > 0)
    total_trades = len(trades)

    return {
        "symbol": sym,
        "strategy": strat,
        "year": year,
        "year_net_pnl": round(year_net, 2),
        "total_trades": total_trades,
        "year_win_rate_pct": round((year_wins / total_trades) * 100.0, 1) if total_trades > 0 else 0.0,
        "months": months_summary
    }
