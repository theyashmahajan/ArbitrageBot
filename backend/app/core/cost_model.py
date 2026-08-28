from datetime import date, datetime
from typing import Dict, List, Literal, Optional, Union
from pydantic import BaseModel

class CostBreakdown(BaseModel):
    brokerage: float
    stt: float
    exchange_charges: float
    sebi_charges: float
    stamp_duty: float
    gst: float
    slippage: float
    total_costs: float

    def to_dict(self) -> Dict[str, float]:
        return {
            "brokerage": round(self.brokerage, 2),
            "stt": round(self.stt, 2),
            "exchange_charges": round(self.exchange_charges, 2),
            "sebi_charges": round(self.sebi_charges, 2),
            "stamp_duty": round(self.stamp_duty, 2),
            "gst": round(self.gst, 2),
            "slippage": round(self.slippage, 2),
            "total_costs": round(self.total_costs, 2),
        }


class OptionLeg(BaseModel):
    action: Literal["BUY", "SELL"]
    premium: float
    quantity: int
    exchange: Literal["NSE", "BSE"] = "NSE"


class CostModel:
    """
    Indian Regulatory and Brokerage Cost Engine.
    Handles versioned rates (pre-April 2026 vs post-April 2026 STT rate hikes).
    """

    BUDGET_2026_EFFECTIVE_DATE = date(2026, 4, 1)

    @classmethod
    def get_stt_rate(cls, trade_date: Union[date, datetime], instrument_type: str = "OPTIONS") -> float:
        """
        STT on options sell premium:
          - Post 1 April 2026: 0.15% (0.0015)
          - Prior: 0.10% (0.0010)
        STT on futures sell contract value:
          - Post 1 April 2026: 0.05% (0.0005)
          - Prior: 0.02% (0.0002)
        """
        if isinstance(trade_date, datetime):
            d = trade_date.date()
        else:
            d = trade_date

        if instrument_type == "OPTIONS":
            return 0.0015 if d >= cls.BUDGET_2026_EFFECTIVE_DATE else 0.0010
        elif instrument_type == "FUTURES":
            return 0.0005 if d >= cls.BUDGET_2026_EFFECTIVE_DATE else 0.0002
        return 0.0015

    @classmethod
    def get_exchange_rate(cls, exchange: str = "NSE") -> float:
        """
        Exchange transaction charges as % of premium:
        NSE: 0.0505% (0.000505)
        BSE: 0.0050% (0.00005)
        """
        if exchange.upper() == "BSE":
            return 0.00005
        return 0.000505

    @classmethod
    def calculate_trade_costs(
        cls,
        legs: List[OptionLeg],
        trade_date: Union[date, datetime],
        brokerage_per_order: float = 20.0,
        slippage_bps: float = 25.0  # 25 bps = 0.25%
    ) -> CostBreakdown:
        """
        Calculate total itemized transaction costs for a set of executed option legs.
        
        Args:
            legs: List of OptionLeg instances (BUY/SELL, premium, quantity, exchange)
            trade_date: Date of the trade for versioned tax rules
            brokerage_per_order: Broker charge per order leg (default ₹20)
            slippage_bps: Slippage half-spread haircut in basis points
        """
        stt_rate = cls.get_stt_rate(trade_date, "OPTIONS")
        sebi_rate = 10.0 / 10000000.0  # ₹10 per crore (0.0001%)
        stamp_duty_rate = 0.00003       # 0.003% on buy leg premium
        gst_rate = 0.18                 # 18% on (brokerage + exchange charges)

        total_brokerage = 0.0
        total_stt = 0.0
        total_exchange = 0.0
        total_sebi = 0.0
        total_stamp_duty = 0.0
        total_slippage = 0.0

        for leg in legs:
            turnover = leg.premium * leg.quantity
            exchange_rate = cls.get_exchange_rate(leg.exchange)
            
            # Brokerage: ₹20 per leg
            total_brokerage += brokerage_per_order
            
            # Exchange charges on premium turnover
            total_exchange += turnover * exchange_rate
            
            # SEBI fee on premium turnover
            total_sebi += turnover * sebi_rate
            
            # STT only on SELL orders
            if leg.action == "SELL":
                total_stt += turnover * stt_rate
                
            # Stamp duty only on BUY orders
            if leg.action == "BUY":
                total_stamp_duty += turnover * stamp_duty_rate
                
            # Slippage haircut
            total_slippage += turnover * (slippage_bps / 10000.0)

        # GST on Brokerage + Exchange Charges
        total_gst = (total_brokerage + total_exchange) * gst_rate

        total_costs = (
            total_brokerage
            + total_stt
            + total_exchange
            + total_sebi
            + total_stamp_duty
            + total_gst
            + total_slippage
        )

        return CostBreakdown(
            brokerage=total_brokerage,
            stt=total_stt,
            exchange_charges=total_exchange,
            sebi_charges=total_sebi,
            stamp_duty=total_stamp_duty,
            gst=total_gst,
            slippage=total_slippage,
            total_costs=total_costs
        )
