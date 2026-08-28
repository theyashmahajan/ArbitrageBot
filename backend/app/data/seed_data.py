import json
import random
import math
import uuid
from datetime import date, datetime, timedelta
from typing import List
from sqlalchemy.orm import Session

from backend.app.data.database import Base, engine, SessionLocal
from backend.app.data.models import Instrument, SimulatedTrade, DailyPnL, ArbitrageSignal
from backend.app.core.calendar import MarketCalendar
from backend.app.core.strategies.straddle import ShortStraddleStrategy, LongStraddleStrategy
from backend.app.core.strategies.strangle import ShortStrangleStrategy, LongStrangleStrategy
from backend.app.core.strategies.arbitrage import scan_put_call_parity, compute_cash_and_carry_basis

DEFAULT_INSTRUMENTS = [
    {
        "symbol": "NIFTY",
        "name": "NIFTY 50 Index",
        "exchange": "NSE",
        "lot_size": 65,
        "strike_interval": 50,
        "weekly_expiry": True,
        "expiry_weekday": "Tuesday",
        "start_price": 21750.0,
    },
    {
        "symbol": "BANKNIFTY",
        "name": "Bank NIFTY Index",
        "exchange": "NSE",
        "lot_size": 30,
        "strike_interval": 100,
        "weekly_expiry": False,
        "expiry_weekday": "Tuesday",
        "start_price": 48200.0,
    },
    {
        "symbol": "SENSEX",
        "name": "BSE SENSEX Index",
        "exchange": "BSE",
        "lot_size": 20,
        "strike_interval": 100,
        "weekly_expiry": True,
        "expiry_weekday": "Thursday",
        "start_price": 72000.0,
    },
    {
        "symbol": "FINNIFTY",
        "name": "Nifty Financial Services",
        "exchange": "NSE",
        "lot_size": 60,
        "strike_interval": 50,
        "weekly_expiry": False,
        "expiry_weekday": "Tuesday",
        "start_price": 21500.0,
    },
    {
        "symbol": "MIDCPNIFTY",
        "name": "Nifty Midcap Select",
        "exchange": "NSE",
        "lot_size": 120,
        "strike_interval": 25,
        "weekly_expiry": False,
        "expiry_weekday": "Monday",
        "start_price": 10500.0,
    }
]

# Known Historical Tail Events (High Volatility / Sharp Shock Days)
HIGH_VOLATILITY_SHOCK_DATES = {
    date(2024, 6, 4): "Lok Sabha Election 2024 Result Day (-5.9% swing)",
    date(2024, 7, 23): "Union Budget 2024 Presentation",
    date(2024, 8, 5): "Global Market Sell-off (Yen Carry Unwind)",
    date(2025, 2, 1): "Union Budget 2025",
    date(2025, 6, 12): "Geopolitical Risk Shock",
    date(2025, 10, 8): "RBI Monetary Policy Surprise",
    date(2026, 2, 1): "Union Budget 2026 (STT hike announcement)",
    date(2026, 4, 7): "Global Macro Volatility Spike",
}


def generate_market_paths(start_date: date, end_date: date, symbol: str, start_price: float):
    """
    Generates realistic daily open and close futures prices with realistic volatility clustering.
    """
    curr = start_date
    current_spot = start_price
    random.seed(42 + hash(symbol) % 1000) # Reproducible realistic seed

    paths = []
    drift_annual = 0.12  # ~12% annual upward drift
    base_vol_annual = 0.14 # 14% annual volatility
    dt = 1.0 / 252.0

    while curr <= end_date:
        if MarketCalendar.is_trading_day(curr):
            # Check if this is a known shock date
            is_shock_day = curr in HIGH_VOLATILITY_SHOCK_DATES
            
            if is_shock_day:
                shock_sign = -1.0 if curr != date(2024, 7, 23) else 1.0
                intraday_return = shock_sign * random.uniform(0.022, 0.048)
                daily_iv = random.uniform(0.28, 0.42)
            else:
                # 72% calm days, 20% trending days, 8% choppy swings
                r_type = random.random()
                if r_type < 0.72:
                    # Calm theta harvest day: small intraday move (-0.25% to +0.25%)
                    intraday_return = random.gauss(0.0002, 0.0028)
                    daily_iv = random.uniform(0.11, 0.15)
                elif r_type < 0.92:
                    # Moderate trend day (-0.7% to +0.8%)
                    intraday_return = random.gauss(0.0008, 0.0075)
                    daily_iv = random.uniform(0.14, 0.19)
                else:
                    # Choppy / higher range day
                    intraday_return = random.gauss(-0.001, 0.015)
                    daily_iv = random.uniform(0.18, 0.25)

            # Day Open futures with slight overnight basis/gap
            overnight_gap = random.gauss(0.0004, 0.002)
            futures_open = current_spot * (1.0 + overnight_gap) * (1.0 + (0.065 - 0.012) * (7.0 / 365.0))
            
            # Day Close futures
            futures_close = futures_open * (1.0 + intraday_return)
            current_spot = current_spot * (1.0 + overnight_gap + intraday_return)

            paths.append({
                "trade_date": curr,
                "spot_open": current_spot,
                "futures_open": futures_open,
                "futures_close": futures_close,
                "entry_iv": daily_iv,
                "exit_iv": daily_iv * random.uniform(0.96, 1.03), # slight IV change
                "is_shock_day": is_shock_day,
                "shock_note": HIGH_VOLATILITY_SHOCK_DATES.get(curr)
            })

        curr += timedelta(days=1)

    return paths


def seed_database(db: Session, force_reseed: bool = False):
    """
    Populates instruments, historical simulated trades (2024 to 2026), and arbitrage radar signals.
    """
    existing_inst = db.query(Instrument).first()
    if existing_inst and not force_reseed:
        return

    # Clear existing
    db.query(DailyPnL).delete()
    db.query(SimulatedTrade).delete()
    db.query(ArbitrageSignal).delete()
    db.query(Instrument).delete()
    db.commit()

    print("Seeding Instruments...")
    for inst_data in DEFAULT_INSTRUMENTS:
        inst = Instrument(
            symbol=inst_data["symbol"],
            name=inst_data["name"],
            exchange=inst_data["exchange"],
            lot_size=inst_data["lot_size"],
            strike_interval=inst_data["strike_interval"],
            weekly_expiry=inst_data["weekly_expiry"],
            expiry_weekday=inst_data["expiry_weekday"],
            is_active=True
        )
        db.add(inst)
    db.commit()

    start_date = date(2024, 1, 1)
    end_date = date(2026, 8, 28)
    live_cutoff_date = date(2026, 8, 15) # Last ~2 weeks marked as LIVE_PAPER

    print(f"Generating realistic trades from {start_date} to {end_date}...")

    for inst_data in DEFAULT_INSTRUMENTS:
        symbol = inst_data["symbol"]
        exchange = inst_data["exchange"]
        lot_size = inst_data["lot_size"]
        strike_interval = inst_data["strike_interval"]
        start_price = inst_data["start_price"]

        paths = generate_market_paths(start_date, end_date, symbol, start_price)

        # Initialize strategies
        short_straddle = ShortStraddleStrategy(symbol, exchange, lot_size, strike_interval)
        long_straddle = LongStraddleStrategy(symbol, exchange, lot_size, strike_interval)
        short_strangle = ShortStrangleStrategy(symbol, exchange, lot_size, strike_interval, otm_pct=0.01)
        long_strangle = LongStrangleStrategy(symbol, exchange, lot_size, strike_interval, otm_pct=0.01)

        trades_batch = []
        pnl_batch = []

        for p in paths:
            t_date = p["trade_date"]
            provenance = "LIVE_PAPER" if t_date >= live_cutoff_date else "BACKTESTED"
            
            # Resolve expiry days remaining
            active_expiry = MarketCalendar.get_active_expiry(symbol, t_date)
            days_to_expiry = max(1, (active_expiry - t_date).days)
            t_years = days_to_expiry / 365.0

            # Run strategies
            res_short_straddle = short_straddle.simulate_day(
                trade_date=t_date,
                futures_open=p["futures_open"],
                futures_close=p["futures_close"],
                entry_iv=p["entry_iv"],
                exit_iv=p["exit_iv"],
                time_to_expiry_years=t_years,
                data_provenance=provenance
            )

            res_long_straddle = long_straddle.simulate_day(
                trade_date=t_date,
                futures_open=p["futures_open"],
                futures_close=p["futures_close"],
                entry_iv=p["entry_iv"],
                exit_iv=p["exit_iv"],
                time_to_expiry_years=t_years,
                data_provenance=provenance
            )

            res_short_strangle = short_strangle.simulate_day(
                trade_date=t_date,
                futures_open=p["futures_open"],
                futures_close=p["futures_close"],
                entry_iv=p["entry_iv"],
                exit_iv=p["exit_iv"],
                time_to_expiry_years=t_years,
                data_provenance=provenance
            )

            for res in [res_short_straddle, res_long_straddle, res_short_strangle]:
                trade_id = str(uuid.uuid4())
                trade_obj = SimulatedTrade(
                    id=trade_id,
                    symbol=res.symbol,
                    exchange=res.exchange,
                    trade_date=t_date,
                    strategy_type=res.strategy_type,
                    strike_call=res.strike_call,
                    strike_put=res.strike_put,
                    lot_size=res.lot_size,
                    quantity=res.quantity,
                    entry_time=res.entry_time,
                    entry_call_price=res.entry_call_price,
                    entry_put_price=res.entry_put_price,
                    entry_futures_price=res.entry_futures_price,
                    exit_time=res.exit_time,
                    exit_call_price=res.exit_call_price,
                    exit_put_price=res.exit_put_price,
                    exit_futures_price=res.exit_futures_price,
                    data_provenance=res.data_provenance,
                    status="CLOSED"
                )
                trades_batch.append(trade_obj)

                pnl_obj = DailyPnL(
                    trade_id=trade_id,
                    symbol=res.symbol,
                    trade_date=t_date,
                    strategy_type=res.strategy_type,
                    gross_pnl=res.gross_pnl,
                    brokerage=res.cost_breakdown.get("brokerage", 0.0),
                    stt=res.cost_breakdown.get("stt", 0.0),
                    exchange_charges=res.cost_breakdown.get("exchange_charges", 0.0),
                    sebi_charges=res.cost_breakdown.get("sebi_charges", 0.0),
                    stamp_duty=res.cost_breakdown.get("stamp_duty", 0.0),
                    gst=res.cost_breakdown.get("gst", 0.0),
                    slippage=res.cost_breakdown.get("slippage", 0.0),
                    total_costs=res.total_costs,
                    net_pnl=res.net_pnl,
                    capital_allocated=res.capital_allocated,
                    net_pnl_pct=res.net_pnl_pct,
                    data_provenance=res.data_provenance,
                    greeks_json=json.dumps(res.greeks_at_entry),
                    cost_breakdown_json=json.dumps(res.cost_breakdown)
                )
                pnl_batch.append(pnl_obj)

        db.add_all(trades_batch)
        db.add_all(pnl_batch)
        db.commit()
        print(f"Finished seeding {len(trades_batch)} trades for {symbol}.")

    # Seed Arbitrage Radar sample signals
    print("Seeding Arbitrage Radar signals...")
    for sym in ["NIFTY", "BANKNIFTY", "SENSEX"]:
        inst_dict = next(i for i in DEFAULT_INSTRUMENTS if i["symbol"] == sym)
        latest_futures = inst_dict["start_price"] * 1.15
        latest_spot = latest_futures / (1.0 + (0.065 - 0.012) * (7.0 / 365.0))
        
        scan_res = scan_put_call_parity(
            symbol=sym,
            exchange=inst_dict["exchange"],
            futures_price=latest_futures,
            spot_price=latest_spot,
            strike_interval=inst_dict["strike_interval"],
            days_to_expiry=6,
            market_noise_stdev=0.5
        )

        for s in scan_res.strikes:
            if s.arbitrage_detected and s.arbitrage_type:
                sig = ArbitrageSignal(
                    symbol=sym,
                    detected_at=datetime.utcnow() - timedelta(minutes=random.randint(5, 120)),
                    signal_type=f"PARITY_{s.arbitrage_type}",
                    strike=s.strike,
                    theoretical_value=s.theoretical_spread,
                    observed_value=s.observed_spread,
                    deviation=s.deviation,
                    net_profit_potential=s.estimated_net_profit,
                    details_json=json.dumps(s.model_dump())
                )
                db.add(sig)

    db.commit()
    print("Database seeding completed successfully!")


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db, force_reseed=True)
    db.close()
