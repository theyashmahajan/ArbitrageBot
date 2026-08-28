from typing import Tuple, List

def snap_to_strike(price: float, strike_interval: int) -> int:
    """
    Snap a reference price (e.g. futures LTP) to the nearest valid strike.
    
    Examples:
        snap_to_strike(24528.5, 50) -> 24550
        snap_to_strike(51240.0, 100) -> 51200
        snap_to_strike(81480.0, 100) -> 81500
    """
    if strike_interval <= 0:
        raise ValueError("strike_interval must be positive")
    return int(round(price / strike_interval) * strike_interval)


def get_strangle_strikes(
    atm_strike: int,
    strike_interval: int,
    otm_pct: float = 0.01
) -> Tuple[int, int]:
    """
    Calculate Out-Of-The-Money (OTM) Call and Put strikes for a strangle given a % offset.
    
    Args:
        atm_strike: The At-The-Money strike
        strike_interval: Strike step (e.g. 50 for Nifty, 100 for Bank Nifty)
        otm_pct: Percentage out of money (e.g. 0.01 for 1%)
        
    Returns:
        (call_strike, put_strike)
    """
    raw_call = atm_strike * (1.0 + otm_pct)
    raw_put = atm_strike * (1.0 - otm_pct)
    
    call_strike = snap_to_strike(raw_call, strike_interval)
    put_strike = snap_to_strike(raw_put, strike_interval)
    
    # Ensure they don't collapse to ATM
    if call_strike <= atm_strike:
        call_strike = atm_strike + strike_interval
    if put_strike >= atm_strike:
        put_strike = atm_strike - strike_interval
        
    return call_strike, put_strike


def generate_strike_chain(
    atm_strike: int,
    strike_interval: int,
    num_wings: int = 5
) -> List[int]:
    """
    Generate an array of strikes centered around ATM strike.
    """
    return [
        atm_strike + i * strike_interval
        for i in range(-num_wings, num_wings + 1)
    ]
