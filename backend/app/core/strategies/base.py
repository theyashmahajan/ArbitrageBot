from abc import ABC, abstractmethod
from datetime import date, datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel

class TradeResult(BaseModel):
    trade_date: str
    symbol: str
    exchange: str
    strategy_type: str
    strike_call: float
    strike_put: float
    lot_size: int
    quantity: int
    entry_time: str
    entry_call_price: float
    entry_put_price: float
    entry_futures_price: float
    exit_time: str
    exit_call_price: float
    exit_put_price: float
    exit_futures_price: float
    gross_pnl: float
    total_costs: float
    net_pnl: float
    capital_allocated: float
    net_pnl_pct: float
    data_provenance: str  # 'LIVE_PAPER' | 'BACKTESTED'
    cost_breakdown: Dict[str, float]
    greeks_at_entry: Dict[str, Any]
    stop_loss_triggered: bool = False
    notes: Optional[str] = None


class BaseStrategy(ABC):
    """Abstract Strategy Base Class for all Index Option Strategies."""

    def __init__(
        self,
        symbol: str,
        exchange: str,
        lot_size: int,
        strike_interval: int,
        capital_allocated: float = 150000.0,
        brokerage_per_order: float = 20.0,
        slippage_bps: float = 25.0
    ):
        self.symbol = symbol
        self.exchange = exchange
        self.lot_size = lot_size
        self.strike_interval = strike_interval
        self.capital_allocated = capital_allocated
        self.brokerage_per_order = brokerage_per_order
        self.slippage_bps = slippage_bps

    @abstractmethod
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
        pass
