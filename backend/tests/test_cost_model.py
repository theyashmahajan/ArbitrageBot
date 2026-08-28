import pytest
from datetime import date
from backend.app.core.cost_model import CostModel, OptionLeg

def test_stt_rate_versioning():
    pre_budget_date = date(2026, 3, 15)
    post_budget_date = date(2026, 4, 15)

    assert CostModel.get_stt_rate(pre_budget_date, "OPTIONS") == 0.0010
    assert CostModel.get_stt_rate(post_budget_date, "OPTIONS") == 0.0015

    assert CostModel.get_stt_rate(pre_budget_date, "FUTURES") == 0.0002
    assert CostModel.get_stt_rate(post_budget_date, "FUTURES") == 0.0005


def test_straddle_cost_calculation():
    # 1 lot Nifty (65 qty), Sell CE @ 120, Sell PE @ 130, Buy back CE @ 100, Buy back PE @ 110
    trade_date = date(2026, 5, 10)
    legs = [
        OptionLeg(action="SELL", premium=120.0, quantity=65, exchange="NSE"),
        OptionLeg(action="SELL", premium=130.0, quantity=65, exchange="NSE"),
        OptionLeg(action="BUY", premium=100.0, quantity=65, exchange="NSE"),
        OptionLeg(action="BUY", premium=110.0, quantity=65, exchange="NSE"),
    ]

    breakdown = CostModel.calculate_trade_costs(legs, trade_date, brokerage_per_order=20.0, slippage_bps=25.0)

    # 4 legs * ₹20 = ₹80 brokerage
    assert breakdown.brokerage == 80.0

    # STT only on SELL legs: (120*65 + 130*65) * 0.0015 = 16250 * 0.0015 = 24.375
    assert abs(breakdown.stt - 24.375) < 1e-2

    # GST on (brokerage + exchange charges)
    assert breakdown.gst > (80.0 * 0.18)

    # Total costs should be positive and reasonable (~₹160 - ₹240)
    assert 120.0 < breakdown.total_costs < 350.0
