import json
from datetime import datetime, date
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from backend.app.data.models import Instrument, SimulatedTrade, DailyPnL
from backend.app.core.pricing.black76 import black76_price, black76_greeks
from backend.app.core.pricing.strike_utils import snap_to_strike
from backend.app.core.cost_model import CostModel, OptionLeg
from backend.app.core.calendar import MarketCalendar

class LiveSimulationState:
    """
    In-memory state tracker for active paper trading sessions.
    """
    def __init__(self):
        self.is_market_open = True
        self.simulated_current_time = "11:30:00"
        self.current_symbol = "NIFTY"
        self.spot_ltp = 24850.25
        self.futures_ltp = 24920.80
        self.atm_strike = 24900
        self.entry_call_price = 142.50
        self.entry_put_price = 138.20
        self.current_call_ltp = 126.80
        self.current_put_ltp = 124.50
        self.lot_size = 65
        self.capital_allocated = 150000.0

    def get_status(self) -> Dict[str, Any]:
        entry_combined = (self.entry_call_price + self.entry_put_price) * self.lot_size
        current_combined = (self.current_call_ltp + self.current_put_ltp) * self.lot_size
        
        # Short straddle gross MTM
        gross_mtm = entry_combined - current_combined
        
        # Itemized estimated costs so far
        legs = [
            OptionLeg(action="SELL", premium=self.entry_call_price, quantity=self.lot_size), # type: ignore
            OptionLeg(action="SELL", premium=self.entry_put_price, quantity=self.lot_size), # type: ignore
            OptionLeg(action="BUY", premium=self.current_call_ltp, quantity=self.lot_size), # type: ignore
            OptionLeg(action="BUY", premium=self.current_put_ltp, quantity=self.lot_size), # type: ignore
        ]
        cost_breakdown = CostModel.calculate_trade_costs(legs, date.today())
        net_mtm = gross_mtm - cost_breakdown.total_costs
        net_mtm_pct = (net_mtm / self.capital_allocated) * 100.0

        return {
            "is_market_open": self.is_market_open,
            "simulated_time": self.simulated_current_time,
            "symbol": self.current_symbol,
            "spot_ltp": round(self.spot_ltp, 2),
            "futures_ltp": round(self.futures_ltp, 2),
            "atm_strike": self.atm_strike,
            "strategy": "SHORT_STRADDLE",
            "entry_time": "09:20:00",
            "entry_call_price": self.entry_call_price,
            "entry_put_price": self.entry_put_price,
            "entry_combined_premium": round(self.entry_call_price + self.entry_put_price, 2),
            "current_call_ltp": round(self.current_call_ltp, 2),
            "current_put_ltp": round(self.current_put_ltp, 2),
            "current_combined_premium": round(self.current_call_ltp + self.current_put_ltp, 2),
            "gross_mtm": round(gross_mtm, 2),
            "estimated_costs": round(cost_breakdown.total_costs, 2),
            "net_mtm": round(net_mtm, 2),
            "net_mtm_pct": round(net_mtm_pct, 2),
            "capital_allocated": self.capital_allocated,
            "data_provenance": "LIVE_PAPER",
            "status": "IN_POSITION"
        }

    def simulate_tick(self, delta_move: float = 0.0) -> Dict[str, Any]:
        """
        Simulate an intraday price tick.
        """
        self.futures_ltp += delta_move
        self.spot_ltp += delta_move * 0.98
        
        # Theta decay + delta movement on options
        decay = 1.20 # ₹1.2 theta decay
        delta_effect = (delta_move / 50.0) * 15.0
        
        self.current_call_ltp = max(0.5, self.current_call_ltp - decay + delta_effect)
        self.current_put_ltp = max(0.5, self.current_put_ltp - decay - delta_effect)
        
        return self.get_status()

live_simulator = LiveSimulationState()
