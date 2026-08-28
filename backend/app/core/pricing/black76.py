import math
import numpy as np
from scipy.stats import norm
from scipy.optimize import brentq
from typing import Dict, Literal, Optional, Union

def black76_price(
    F: float,
    K: float,
    T: float,
    r: float,
    sigma: float,
    option_type: Literal["call", "put"] = "call"
) -> float:
    """
    Black-76 pricing formula for European options on futures.
    
    Args:
        F: Underlying futures price
        K: Strike price
        T: Time to expiry in years (e.g. 7/365 for 7 days)
        r: Risk-free interest rate (e.g. 0.065 for 6.5%)
        sigma: Implied volatility (e.g. 0.15 for 15%)
        option_type: 'call' or 'put'
        
    Returns:
        Theoretical option price
    """
    if T <= 1e-6:
        # At expiry
        if option_type == "call":
            return max(0.0, F - K)
        else:
            return max(0.0, K - F)
            
    if sigma <= 1e-6:
        discount = math.exp(-r * T)
        if option_type == "call":
            return discount * max(0.0, F - K)
        else:
            return discount * max(0.0, K - F)

    d1 = (math.log(F / K) + 0.5 * sigma ** 2 * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    discount = math.exp(-r * T)

    if option_type == "call":
        price = discount * (F * norm.cdf(d1) - K * norm.cdf(d2))
    else:
        price = discount * (K * norm.cdf(-d2) - F * norm.cdf(-d1))

    return max(0.0, price)


def black76_greeks(
    F: float,
    K: float,
    T: float,
    r: float,
    sigma: float,
    option_type: Literal["call", "put"] = "call"
) -> Dict[str, float]:
    """
    Compute analytical Greeks for European futures options under Black-76.
    
    Returns:
        Dict with keys: 'delta', 'gamma', 'theta', 'vega', 'rho'
    """
    if T <= 1e-6 or sigma <= 1e-6:
        is_call = (option_type == "call")
        return {
            "delta": 1.0 if (is_call and F > K) else (-1.0 if (not is_call and F < K) else 0.0),
            "gamma": 0.0,
            "theta": 0.0,
            "vega": 0.0,
            "rho": 0.0
        }

    sqrt_T = math.sqrt(T)
    d1 = (math.log(F / K) + 0.5 * sigma ** 2 * T) / (sigma * sqrt_T)
    d2 = d1 - sigma * sqrt_T
    discount = math.exp(-r * T)
    pdf_d1 = norm.pdf(d1)

    # Gamma (identical for Call and Put)
    gamma = (discount * pdf_d1) / (F * sigma * sqrt_T)

    # Vega (1% change in volatility = divide by 100)
    vega = (F * discount * sqrt_T * pdf_d1) / 100.0

    if option_type == "call":
        delta = discount * norm.cdf(d1)
        # Theta: 1-day decay (divide annualized theta by 365)
        annual_theta = (
            -(F * discount * pdf_d1 * sigma) / (2.0 * sqrt_T)
            + r * discount * (F * norm.cdf(d1) - K * norm.cdf(d2))
        )
        rho = -T * discount * (F * norm.cdf(d1) - K * norm.cdf(d2)) / 100.0
    else:
        delta = -discount * norm.cdf(-d1)
        annual_theta = (
            -(F * discount * pdf_d1 * sigma) / (2.0 * sqrt_T)
            + r * discount * (K * norm.cdf(-d2) - F * norm.cdf(-d1))
        )
        rho = -T * discount * (K * norm.cdf(-d2) - F * norm.cdf(-d1)) / 100.0

    daily_theta = annual_theta / 365.0

    return {
        "delta": round(delta, 4),
        "gamma": round(gamma, 6),
        "theta": round(daily_theta, 4),
        "vega": round(vega, 4),
        "rho": round(rho, 4)
    }


def implied_volatility(
    observed_price: float,
    F: float,
    K: float,
    T: float,
    r: float,
    option_type: Literal["call", "put"] = "call",
    initial_guess: float = 0.20,
    max_iter: int = 100,
    tol: float = 1e-5
) -> Optional[float]:
    """
    Solve for Implied Volatility (IV) given an observed market price using Newton-Raphson,
    falling back to Brent's method if necessary.
    """
    if observed_price <= 0 or T <= 1e-6:
        return None

    # Lower bound (intrinsic discounted price)
    discount = math.exp(-r * T)
    intrinsic = discount * max(0.0, (F - K) if option_type == "call" else (K - F))
    if observed_price < intrinsic - 1e-4:
        return None

    sigma = initial_guess
    for _ in range(max_iter):
        price = black76_price(F, K, T, r, sigma, option_type)
        diff = price - observed_price
        if abs(diff) < tol:
            return round(sigma, 4)
        
        # Vega (unscaled)
        d1 = (math.log(F / K) + 0.5 * sigma ** 2 * T) / (sigma * math.sqrt(T))
        vega_raw = F * discount * math.sqrt(T) * norm.pdf(d1)
        
        if vega_raw < 1e-8:
            break
            
        sigma_new = sigma - diff / vega_raw
        if sigma_new <= 0.001 or sigma_new > 5.0:
            break
        sigma = sigma_new

    # Fallback to Brent's method
    def objective(sig: float) -> float:
        return black76_price(F, K, T, r, sig, option_type) - observed_price

    try:
        sol = brentq(objective, 0.001, 5.0, xtol=tol)
        return round(sol, 4)
    except Exception:
        return None
