import math
from datetime import date
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from backend.app.core.pricing.strike_utils import generate_strike_chain
from backend.app.core.pricing.black76 import black76_price, implied_volatility

class ParityStrikeData(BaseModel):
    strike: float
    call_ltp: float
    put_ltp: float
    futures_price: float
    observed_spread: float        # (C - P)
    theoretical_spread: float     # e^(-rT) * (F - K)
    deviation: float              # Observed - Theoretical
    deviation_pct: float
    arbitrage_detected: bool
    arbitrage_type: Optional[str] # "CONVERSION" | "REVERSAL" | None
    estimated_net_profit: float   # Per unit after costs
    call_iv: float
    put_iv: float


class ParityScanResult(BaseModel):
    symbol: str
    exchange: str
    futures_price: float
    spot_price: float
    time_to_expiry_days: int
    risk_free_rate: float
    hurdle_cost_per_unit: float
    strikes: List[ParityStrikeData]
    total_opportunities_found: int


class BasisDataPoint(BaseModel):
    date_str: str
    spot_price: float
    futures_price: float
    fair_futures_price: float
    observed_basis: float           # Futures - Spot
    fair_basis: float               # Fair Futures - Spot
    basis_deviation: float          # Observed - Fair
    annualized_basis_yield_pct: float
    arbitrage_window_open: bool


def scan_put_call_parity(
    symbol: str,
    exchange: str,
    futures_price: float,
    spot_price: float,
    strike_interval: int,
    days_to_expiry: int = 7,
    risk_free_rate: float = 0.065,
    base_iv: float = 0.15,
    hurdle_cost_per_unit: float = 2.0,  # ~₹2 per unit for round-trip friction
    market_noise_stdev: float = 0.0
) -> ParityScanResult:
    """
    Scans the option chain for Put-Call Parity mispricings:
      Theoretical Parity: C - P = e^(-rT) * (F - K)
    """
    T = max(1e-4, days_to_expiry / 365.0)
    discount = math.exp(-risk_free_rate * T)
    atm_strike = int(round(futures_price / strike_interval) * strike_interval)
    strikes = generate_strike_chain(atm_strike, strike_interval, num_wings=5)

    strike_data_list: List[ParityStrikeData] = []
    opp_count = 0

    for K in strikes:
        # Theoretical baseline prices
        c_theo = black76_price(futures_price, K, T, risk_free_rate, base_iv, "call")
        p_theo = black76_price(futures_price, K, T, risk_free_rate, base_iv, "put")

        # In real market, micro-imbalances cause deviations
        # Intentionally inject slight market friction/noise for strikes away from ATM
        distance_ratio = (K - atm_strike) / (futures_price + 1e-6)
        noise = distance_ratio * 3.5 + market_noise_stdev

        c_ltp = max(0.5, round(c_theo + (noise if noise > 0 else noise * 0.5), 2))
        p_ltp = max(0.5, round(p_theo - (noise if noise < 0 else noise * 0.5), 2))

        observed_spread = round(c_ltp - p_ltp, 2)
        theoretical_spread = round(discount * (futures_price - K), 2)
        deviation = round(observed_spread - theoretical_spread, 2)
        deviation_pct = round((abs(deviation) / (c_ltp + p_ltp + 1e-6)) * 100.0, 2)

        # Check if deviation exceeds transaction cost hurdle
        has_arb = abs(deviation) > hurdle_cost_per_unit
        arb_type = None
        net_profit = 0.0

        if has_arb:
            opp_count += 1
            if deviation > hurdle_cost_per_unit:
                # Call is rich / Put is cheap => Conversion Arb: Sell Call, Buy Put, Buy Futures
                arb_type = "CONVERSION"
                net_profit = round(deviation - hurdle_cost_per_unit, 2)
            elif deviation < -hurdle_cost_per_unit:
                # Call is cheap / Put is rich => Reversal Arb: Buy Call, Sell Put, Short Futures
                arb_type = "REVERSAL"
                net_profit = round(abs(deviation) - hurdle_cost_per_unit, 2)

        c_iv = implied_volatility(c_ltp, futures_price, K, T, risk_free_rate, "call") or base_iv
        p_iv = implied_volatility(p_ltp, futures_price, K, T, risk_free_rate, "put") or base_iv

        strike_data_list.append(ParityStrikeData(
            strike=float(K),
            call_ltp=c_ltp,
            put_ltp=p_ltp,
            futures_price=round(futures_price, 2),
            observed_spread=observed_spread,
            theoretical_spread=theoretical_spread,
            deviation=deviation,
            deviation_pct=deviation_pct,
            arbitrage_detected=bool(has_arb),
            arbitrage_type=arb_type,
            estimated_net_profit=net_profit,
            call_iv=round(c_iv * 100.0, 2),
            put_iv=round(p_iv * 100.0, 2)
        ))

    return ParityScanResult(
        symbol=symbol,
        exchange=exchange,
        futures_price=round(futures_price, 2),
        spot_price=round(spot_price, 2),
        time_to_expiry_days=days_to_expiry,
        risk_free_rate=risk_free_rate,
        hurdle_cost_per_unit=hurdle_cost_per_unit,
        strikes=strike_data_list,
        total_opportunities_found=opp_count
    )


def compute_cash_and_carry_basis(
    spot_price: float,
    futures_price: float,
    days_to_expiry: int,
    risk_free_rate: float = 0.065,
    dividend_yield: float = 0.012,  # ~1.2% index dividend yield for Nifty
    date_str: str = ""
) -> BasisDataPoint:
    """
    Compute Cash-and-Carry Fair Value & Basis:
      F_fair = S * e^((r - q) * T)
    """
    T = max(1e-4, days_to_expiry / 365.0)
    fair_futures = spot_price * math.exp((risk_free_rate - dividend_yield) * T)
    
    observed_basis = futures_price - spot_price
    fair_basis = fair_futures - spot_price
    deviation = observed_basis - fair_basis
    
    annualized_yield = (observed_basis / spot_price) * (365.0 / max(1, days_to_expiry)) * 100.0
    
    # An arb window is open if observed basis significantly exceeds fair basis + cost friction (~15 bps)
    arb_open = deviation > (spot_price * 0.0015)

    return BasisDataPoint(
        date_str=date_str,
        spot_price=round(spot_price, 2),
        futures_price=round(futures_price, 2),
        fair_futures_price=round(fair_futures, 2),
        observed_basis=round(observed_basis, 2),
        fair_basis=round(fair_basis, 2),
        basis_deviation=round(deviation, 2),
        annualized_basis_yield_pct=round(annualized_yield, 2),
        arbitrage_window_open=bool(arb_open)
    )
