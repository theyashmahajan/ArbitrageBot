import math
from typing import List, Dict, Any, Optional
import numpy as np
from pydantic import BaseModel

class DailyRecord(BaseModel):
    trade_date: str
    net_pnl: float
    gross_pnl: float
    total_costs: float
    net_pnl_pct: float
    capital_allocated: float
    data_provenance: str = "BACKTESTED"


class RiskMetricsScorecard(BaseModel):
    total_trades: int
    win_days: int
    loss_days: int
    flat_days: int
    win_rate_pct: float
    total_gross_pnl: float
    total_costs: float
    total_net_pnl: float
    total_return_pct: float
    avg_win: float
    avg_loss: float
    profit_factor: float
    max_single_day_gain: float
    max_single_day_loss: float
    max_drawdown_amount: float
    max_drawdown_pct: float
    tail_ratio: float
    sharpe_ratio: float
    sortino_ratio: float
    calmar_ratio: float
    annualized_return_pct: float
    sharpe_disclaimer: str = (
        "Note: Sharpe Ratio assumes normal distribution. For short-volatility strategies, "
        "Sharpe ratio tends to be high during quiet periods but can understate catastrophic tail risk."
    )


def compute_risk_metrics(
    records: List[DailyRecord],
    risk_free_rate: float = 0.065
) -> RiskMetricsScorecard:
    """
    Compute comprehensive quantitative risk and performance metrics from daily P&L records.
    """
    if not records:
        return RiskMetricsScorecard(
            total_trades=0, win_days=0, loss_days=0, flat_days=0, win_rate_pct=0.0,
            total_gross_pnl=0.0, total_costs=0.0, total_net_pnl=0.0, total_return_pct=0.0,
            avg_win=0.0, avg_loss=0.0, profit_factor=0.0, max_single_day_gain=0.0,
            max_single_day_loss=0.0, max_drawdown_amount=0.0, max_drawdown_pct=0.0,
            tail_ratio=0.0, sharpe_ratio=0.0, sortino_ratio=0.0, calmar_ratio=0.0,
            annualized_return_pct=0.0
        )

    net_pnls = np.array([r.net_pnl for r in records], dtype=float)
    gross_pnls = np.array([r.gross_pnl for r in records], dtype=float)
    costs = np.array([r.total_costs for r in records], dtype=float)
    pct_returns = np.array([r.net_pnl_pct for r in records], dtype=float)
    capital = records[0].capital_allocated if records[0].capital_allocated > 0 else 100000.0

    total_trades = len(records)
    wins = net_pnls[net_pnls > 0]
    losses = net_pnls[net_pnls < 0]
    flats = net_pnls[net_pnls == 0]

    win_days = len(wins)
    loss_days = len(losses)
    flat_days = len(flats)
    win_rate_pct = round((win_days / total_trades) * 100.0, 2) if total_trades > 0 else 0.0

    total_gross = float(np.sum(gross_pnls))
    total_cost = float(np.sum(costs))
    total_net = float(np.sum(net_pnls))
    total_return_pct = round((total_net / capital) * 100.0, 2)

    avg_win = float(np.mean(wins)) if win_days > 0 else 0.0
    avg_loss = float(np.mean(losses)) if loss_days > 0 else 0.0

    total_loss_sum = abs(float(np.sum(losses)))
    total_win_sum = float(np.sum(wins))
    profit_factor = round(total_win_sum / total_loss_sum, 2) if total_loss_sum > 0 else (99.9 if total_win_sum > 0 else 0.0)

    max_gain = float(np.max(net_pnls)) if total_trades > 0 else 0.0
    max_loss = float(np.min(net_pnls)) if total_trades > 0 else 0.0

    # Cumulative equity and Drawdown calculation
    cum_pnl = np.cumsum(net_pnls)
    equity_curve = capital + cum_pnl
    running_max = np.maximum.accumulate(equity_curve)
    drawdowns = equity_curve - running_max
    drawdown_pcts = (drawdowns / running_max) * 100.0

    max_drawdown_amount = abs(float(np.min(drawdowns))) if len(drawdowns) > 0 else 0.0
    max_drawdown_pct = abs(float(np.min(drawdown_pcts))) if len(drawdown_pcts) > 0 else 0.0

    # Tail Ratio: Worst Day magnitude vs Average Day magnitude
    avg_day_abs = float(np.mean(np.abs(net_pnls))) if len(net_pnls) > 0 else 1.0
    tail_ratio = round(abs(max_loss) / (avg_day_abs if avg_day_abs > 0 else 1.0), 2)

    # Annualized Return & Volatility
    daily_rf = (1.0 + risk_free_rate) ** (1.0 / 252.0) - 1.0
    daily_returns = net_pnls / capital
    excess_returns = daily_returns - daily_rf

    mean_excess = np.mean(excess_returns)
    std_excess = np.std(daily_returns, ddof=1) if len(daily_returns) > 1 else 0.0

    annualized_return_pct = round((np.mean(daily_returns) * 252.0) * 100.0, 2)

    if std_excess > 1e-6:
        sharpe_ratio = round(float((np.mean(daily_returns) - daily_rf) / std_excess * math.sqrt(252.0)), 2)
    else:
        sharpe_ratio = 0.0

    # Sortino Ratio (Downside deviation only)
    downside_returns = daily_returns[daily_returns < 0]
    if len(downside_returns) > 1:
        downside_std = np.std(downside_returns, ddof=1)
        sortino_ratio = round(float((np.mean(daily_returns) - daily_rf) / downside_std * math.sqrt(252.0)), 2)
    else:
        sortino_ratio = sharpe_ratio

    # Calmar Ratio (Annualized Return / Max Drawdown %)
    calmar_ratio = round(annualized_return_pct / max_drawdown_pct, 2) if max_drawdown_pct > 0.01 else 0.0

    return RiskMetricsScorecard(
        total_trades=total_trades,
        win_days=win_days,
        loss_days=loss_days,
        flat_days=flat_days,
        win_rate_pct=win_rate_pct,
        total_gross_pnl=round(total_gross, 2),
        total_costs=round(total_cost, 2),
        total_net_pnl=round(total_net, 2),
        total_return_pct=total_return_pct,
        avg_win=round(avg_win, 2),
        avg_loss=round(avg_loss, 2),
        profit_factor=profit_factor,
        max_single_day_gain=round(max_gain, 2),
        max_single_day_loss=round(max_loss, 2),
        max_drawdown_amount=round(max_drawdown_amount, 2),
        max_drawdown_pct=round(max_drawdown_pct, 2),
        tail_ratio=tail_ratio,
        sharpe_ratio=sharpe_ratio,
        sortino_ratio=sortino_ratio,
        calmar_ratio=calmar_ratio,
        annualized_return_pct=annualized_return_pct
    )
