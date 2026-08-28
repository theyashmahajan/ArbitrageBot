import pytest
from datetime import date
from backend.app.core.strategies.straddle import ShortStraddleStrategy, LongStraddleStrategy
from backend.app.core.strategies.arbitrage import scan_put_call_parity, compute_cash_and_carry_basis

def test_short_and_long_straddle_pnl_symmetry():
    t_date = date(2026, 6, 10)
    short_strat = ShortStraddleStrategy("NIFTY", "NSE", lot_size=65, strike_interval=50)
    long_strat = LongStraddleStrategy("NIFTY", "NSE", lot_size=65, strike_interval=50)

    # Calm day with flat futures
    res_short = short_strat.simulate_day(
        trade_date=t_date,
        futures_open=24500.0,
        futures_close=24500.0,
        entry_iv=0.15,
        exit_iv=0.15,
        time_to_expiry_years=7.0 / 365.0
    )

    res_long = long_strat.simulate_day(
        trade_date=t_date,
        futures_open=24500.0,
        futures_close=24500.0,
        entry_iv=0.15,
        exit_iv=0.15,
        time_to_expiry_years=7.0 / 365.0
    )

    # On a calm day, Short Straddle makes gross profit from theta, Long Straddle loses gross premium
    assert res_short.gross_pnl > 0
    assert res_long.gross_pnl < 0
    # Gross P&Ls are mirror opposites (before transaction costs)
    assert abs(res_short.gross_pnl + res_long.gross_pnl) < 1e-2

    # After costs, both pay transaction costs
    assert res_short.total_costs > 0
    assert res_long.total_costs > 0


def test_put_call_parity_scanner():
    res = scan_put_call_parity(
        symbol="NIFTY",
        exchange="NSE",
        futures_price=24500.0,
        spot_price=24420.0,
        strike_interval=50,
        days_to_expiry=7,
        hurdle_cost_per_unit=1.5
    )

    assert len(res.strikes) == 11  # 5 wings on each side + ATM
    atm_data = next(s for s in res.strikes if s.strike == 24500.0)
    assert abs(atm_data.theoretical_spread) < 1.0


def test_cash_and_carry_basis():
    dp = compute_cash_and_carry_basis(
        spot_price=24000.0,
        futures_price=24080.0,
        days_to_expiry=20,
        date_str="2026-06-10"
    )

    assert dp.observed_basis == 80.0
    assert dp.fair_futures_price > dp.spot_price
    assert dp.annualized_basis_yield_pct > 0
