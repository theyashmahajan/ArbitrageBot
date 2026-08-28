import pytest
import math
from backend.app.core.pricing.black76 import black76_price, black76_greeks, implied_volatility
from backend.app.core.pricing.strike_utils import snap_to_strike, get_strangle_strikes

def test_black76_atm_call_put_parity():
    F = 24500.0
    K = 24500.0
    T = 7.0 / 365.0
    r = 0.065
    sigma = 0.15

    call_price = black76_price(F, K, T, r, sigma, "call")
    put_price = black76_price(F, K, T, r, sigma, "put")

    # For ATM (F=K), Call and Put prices under Black-76 should be identical
    assert abs(call_price - put_price) < 1e-4
    assert call_price > 50.0  # reasonable positive premium


def test_black76_greeks():
    F = 24500.0
    K = 24500.0
    T = 7.0 / 365.0
    r = 0.065
    sigma = 0.15

    call_greeks = black76_greeks(F, K, T, r, sigma, "call")
    put_greeks = black76_greeks(F, K, T, r, sigma, "put")

    # ATM Call Delta ~ 0.5, Put Delta ~ -0.5
    assert 0.45 < call_greeks["delta"] < 0.55
    assert -0.55 < put_greeks["delta"] < -0.45

    # Gamma and Vega should be positive
    assert call_greeks["gamma"] > 0
    assert call_greeks["vega"] > 0
    assert abs(call_greeks["gamma"] - put_greeks["gamma"]) < 1e-6
    assert abs(call_greeks["vega"] - put_greeks["vega"]) < 1e-4

    # Theta should decay option value (negative for long)
    assert call_greeks["theta"] < 0
    assert put_greeks["theta"] < 0


def test_implied_volatility_solver():
    F = 24500.0
    K = 24500.0
    T = 7.0 / 365.0
    r = 0.065
    target_sigma = 0.18

    price = black76_price(F, K, T, r, target_sigma, "call")
    solved_iv = implied_volatility(price, F, K, T, r, "call")

    assert solved_iv is not None
    assert abs(solved_iv - target_sigma) < 1e-3


def test_strike_snapping():
    assert snap_to_strike(24528.5, 50) == 24550
    assert snap_to_strike(24510.0, 50) == 24500
    assert snap_to_strike(51240.0, 100) == 51200
    assert snap_to_strike(81480.0, 100) == 81500

    call_k, put_k = get_strangle_strikes(24500, 50, otm_pct=0.01)
    assert call_k > 24500
    assert put_k < 24500
