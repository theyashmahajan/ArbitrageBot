from datetime import date
from typing import Optional, Dict, Any
from backend.app.core.strategies.base import BaseStrategy, TradeResult
from backend.app.core.pricing.black76 import black76_price, black76_greeks
from backend.app.core.pricing.strike_utils import snap_to_strike, get_strangle_strikes
from backend.app.core.cost_model import CostModel, OptionLeg

class ShortStrangleStrategy(BaseStrategy):
    """
    Intraday OTM Short Strangle Strategy.
    - Sells 1 lot OTM Call + 1 lot OTM Put at 9:20 AM.
    - Squares off both legs at 3:15 PM.
    """

    def __init__(
        self,
        symbol: str,
        exchange: str,
        lot_size: int,
        strike_interval: int,
        otm_pct: float = 0.01,
        capital_allocated: float = 150000.0,
        brokerage_per_order: float = 20.0,
        slippage_bps: float = 25.0
    ):
        super().__init__(symbol, exchange, lot_size, strike_interval, capital_allocated, brokerage_per_order, slippage_bps)
        self.otm_pct = otm_pct

    def simulate_day(
        self,
        trade_date: date,
        futures_open: float,
        futures_close: float,
        entry_iv: float = 0.15,
        exit_iv: float = 0.15,
        time_to_expiry_years: float = 7.0 / 365.0,
        risk_free_rate: float = 0.065,
        data_provenance: str = "BACKTESTED",
        stop_loss_pct: Optional[float] = None
    ) -> TradeResult:
        atm_strike = snap_to_strike(futures_open, self.strike_interval)
        call_strike, put_strike = get_strangle_strikes(atm_strike, self.strike_interval, self.otm_pct)

        t_entry = max(1e-4, time_to_expiry_years)
        call_entry = black76_price(futures_open, call_strike, t_entry, risk_free_rate, entry_iv, "call")
        put_entry = black76_price(futures_open, put_strike, t_entry, risk_free_rate, entry_iv, "put")

        call_greeks = black76_greeks(futures_open, call_strike, t_entry, risk_free_rate, entry_iv, "call")
        put_greeks = black76_greeks(futures_open, put_strike, t_entry, risk_free_rate, entry_iv, "put")

        combined_greeks = {
            "net_delta": round(-(call_greeks["delta"] + put_greeks["delta"]), 4),
            "gamma": round(-(call_greeks["gamma"] + put_greeks["gamma"]), 6),
            "theta_daily_rupees": round((call_greeks["theta"] + put_greeks["theta"]) * self.lot_size, 2),
            "vega": round(-(call_greeks["vega"] + put_greeks["vega"]), 4),
            "iv": round(entry_iv * 100.0, 2),
            "call_entry": round(call_entry, 2),
            "put_entry": round(put_entry, 2),
        }

        t_exit = max(1e-5, time_to_expiry_years - (6.0 / (24.0 * 365.0)))
        call_exit = black76_price(futures_close, call_strike, t_exit, risk_free_rate, exit_iv, "call")
        put_exit = black76_price(futures_close, put_strike, t_exit, risk_free_rate, exit_iv, "put")

        entry_premium_sum = call_entry + put_entry
        exit_premium_sum = call_exit + put_exit

        stop_loss_triggered = False
        if stop_loss_pct is not None and stop_loss_pct > 0:
            max_allowed = entry_premium_sum * (1.0 + stop_loss_pct)
            if exit_premium_sum > max_allowed:
                exit_premium_sum = max_allowed
                stop_loss_triggered = True
                ratio = max_allowed / (call_exit + put_exit + 1e-6)
                call_exit *= ratio
                put_exit *= ratio

        gross_pnl = (entry_premium_sum - exit_premium_sum) * self.lot_size

        legs = [
            OptionLeg(action="SELL", premium=call_entry, quantity=self.lot_size, exchange=self.exchange), # type: ignore
            OptionLeg(action="SELL", premium=put_entry, quantity=self.lot_size, exchange=self.exchange), # type: ignore
            OptionLeg(action="BUY", premium=call_exit, quantity=self.lot_size, exchange=self.exchange), # type: ignore
            OptionLeg(action="BUY", premium=put_exit, quantity=self.lot_size, exchange=self.exchange), # type: ignore
        ]

        cost_breakdown = CostModel.calculate_trade_costs(
            legs=legs,
            trade_date=trade_date,
            brokerage_per_order=self.brokerage_per_order,
            slippage_bps=self.slippage_bps
        )

        net_pnl = gross_pnl - cost_breakdown.total_costs
        net_pnl_pct = round((net_pnl / self.capital_allocated) * 100.0, 3)

        return TradeResult(
            trade_date=trade_date.isoformat(),
            symbol=self.symbol,
            exchange=self.exchange,
            strategy_type="SHORT_STRANGLE",
            strike_call=float(call_strike),
            strike_put=float(put_strike),
            lot_size=self.lot_size,
            quantity=self.lot_size,
            entry_time="09:20:00",
            entry_call_price=round(call_entry, 2),
            entry_put_price=round(put_entry, 2),
            entry_futures_price=round(futures_open, 2),
            exit_time="15:15:00",
            exit_call_price=round(call_exit, 2),
            exit_put_price=round(put_exit, 2),
            exit_futures_price=round(futures_close, 2),
            gross_pnl=round(gross_pnl, 2),
            total_costs=round(cost_breakdown.total_costs, 2),
            net_pnl=round(net_pnl, 2),
            capital_allocated=self.capital_allocated,
            net_pnl_pct=net_pnl_pct,
            data_provenance=data_provenance,
            cost_breakdown=cost_breakdown.to_dict(),
            greeks_at_entry=combined_greeks,
            stop_loss_triggered=stop_loss_triggered,
            notes=f"OTM Short Strangle (±{self.otm_pct*100:.1f}%)"
        )


class LongStrangleStrategy(BaseStrategy):
    """
    Intraday OTM Long Strangle Strategy.
    - Buys 1 lot OTM Call + 1 lot OTM Put at 9:20 AM.
    - Squares off both legs at 3:15 PM.
    """

    def __init__(
        self,
        symbol: str,
        exchange: str,
        lot_size: int,
        strike_interval: int,
        otm_pct: float = 0.01,
        capital_allocated: float = 150000.0,
        brokerage_per_order: float = 20.0,
        slippage_bps: float = 25.0
    ):
        super().__init__(symbol, exchange, lot_size, strike_interval, capital_allocated, brokerage_per_order, slippage_bps)
        self.otm_pct = otm_pct

    def simulate_day(
        self,
        trade_date: date,
        futures_open: float,
        futures_close: float,
        entry_iv: float = 0.15,
        exit_iv: float = 0.15,
        time_to_expiry_years: float = 7.0 / 365.0,
        risk_free_rate: float = 0.065,
        data_provenance: str = "BACKTESTED",
        stop_loss_pct: Optional[float] = None
    ) -> TradeResult:
        atm_strike = snap_to_strike(futures_open, self.strike_interval)
        call_strike, put_strike = get_strangle_strikes(atm_strike, self.strike_interval, self.otm_pct)

        t_entry = max(1e-4, time_to_expiry_years)
        call_entry = black76_price(futures_open, call_strike, t_entry, risk_free_rate, entry_iv, "call")
        put_entry = black76_price(futures_open, put_strike, t_entry, risk_free_rate, entry_iv, "put")

        call_greeks = black76_greeks(futures_open, call_strike, t_entry, risk_free_rate, entry_iv, "call")
        put_greeks = black76_greeks(futures_open, put_strike, t_entry, risk_free_rate, entry_iv, "put")

        combined_greeks = {
            "net_delta": round(call_greeks["delta"] + put_greeks["delta"], 4),
            "gamma": round(call_greeks["gamma"] + put_greeks["gamma"], 6),
            "theta_daily_rupees": round(-(call_greeks["theta"] + put_greeks["theta"]) * self.lot_size, 2),
            "vega": round(call_greeks["vega"] + put_greeks["vega"], 4),
            "iv": round(entry_iv * 100.0, 2),
            "call_entry": round(call_entry, 2),
            "put_entry": round(put_entry, 2),
        }

        t_exit = max(1e-5, time_to_expiry_years - (6.0 / (24.0 * 365.0)))
        call_exit = black76_price(futures_close, call_strike, t_exit, risk_free_rate, exit_iv, "call")
        put_exit = black76_price(futures_close, put_strike, t_exit, risk_free_rate, exit_iv, "put")

        entry_premium_sum = call_entry + put_entry
        exit_premium_sum = call_exit + put_exit

        gross_pnl = (exit_premium_sum - entry_premium_sum) * self.lot_size

        legs = [
            OptionLeg(action="BUY", premium=call_entry, quantity=self.lot_size, exchange=self.exchange), # type: ignore
            OptionLeg(action="BUY", premium=put_entry, quantity=self.lot_size, exchange=self.exchange), # type: ignore
            OptionLeg(action="SELL", premium=call_exit, quantity=self.lot_size, exchange=self.exchange), # type: ignore
            OptionLeg(action="SELL", premium=put_exit, quantity=self.lot_size, exchange=self.exchange), # type: ignore
        ]

        cost_breakdown = CostModel.calculate_trade_costs(
            legs=legs,
            trade_date=trade_date,
            brokerage_per_order=self.brokerage_per_order,
            slippage_bps=self.slippage_bps
        )

        net_pnl = gross_pnl - cost_breakdown.total_costs
        net_pnl_pct = round((net_pnl / self.capital_allocated) * 100.0, 3)

        return TradeResult(
            trade_date=trade_date.isoformat(),
            symbol=self.symbol,
            exchange=self.exchange,
            strategy_type="LONG_STRANGLE",
            strike_call=float(call_strike),
            strike_put=float(put_strike),
            lot_size=self.lot_size,
            quantity=self.lot_size,
            entry_time="09:20:00",
            entry_call_price=round(call_entry, 2),
            entry_put_price=round(put_entry, 2),
            entry_futures_price=round(futures_open, 2),
            exit_time="15:15:00",
            exit_call_price=round(call_exit, 2),
            exit_put_price=round(put_exit, 2),
            exit_futures_price=round(futures_close, 2),
            gross_pnl=round(gross_pnl, 2),
            total_costs=round(cost_breakdown.total_costs, 2),
            net_pnl=round(net_pnl, 2),
            capital_allocated=self.capital_allocated,
            net_pnl_pct=net_pnl_pct,
            data_provenance=data_provenance,
            cost_breakdown=cost_breakdown.to_dict(),
            greeks_at_entry=combined_greeks,
            stop_loss_triggered=False,
            notes=f"OTM Long Strangle (±{self.otm_pct*100:.1f}%)"
        )
