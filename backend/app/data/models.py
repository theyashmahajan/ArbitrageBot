import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, Integer, Float, Boolean, Date, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.data.database import Base

class Instrument(Base):
    __tablename__ = "instruments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    symbol = Column(String(32), unique=True, index=True, nullable=False)
    name = Column(String(64), nullable=False)
    exchange = Column(String(16), nullable=False) # NSE, BSE
    lot_size = Column(Integer, nullable=False)
    strike_interval = Column(Integer, nullable=False)
    weekly_expiry = Column(Boolean, default=True)
    expiry_weekday = Column(String(16), default="Tuesday")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class SimulatedTrade(Base):
    __tablename__ = "simulated_trades"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    symbol = Column(String(32), index=True, nullable=False)
    exchange = Column(String(16), nullable=False)
    trade_date = Column(Date, index=True, nullable=False)
    strategy_type = Column(String(32), index=True, nullable=False) # SHORT_STRADDLE, LONG_STRADDLE, etc.
    strike_call = Column(Float, nullable=False)
    strike_put = Column(Float, nullable=False)
    lot_size = Column(Integer, nullable=False)
    quantity = Column(Integer, nullable=False)
    
    entry_time = Column(String(16), default="09:20:00")
    entry_call_price = Column(Float, nullable=False)
    entry_put_price = Column(Float, nullable=False)
    entry_futures_price = Column(Float, nullable=False)
    
    exit_time = Column(String(16), default="15:15:00")
    exit_call_price = Column(Float, nullable=False)
    exit_put_price = Column(Float, nullable=False)
    exit_futures_price = Column(Float, nullable=False)
    
    data_provenance = Column(String(16), default="BACKTESTED") # LIVE_PAPER, BACKTESTED
    status = Column(String(16), default="CLOSED")
    created_at = Column(DateTime, default=datetime.utcnow)

    pnl = relationship("DailyPnL", back_populates="trade", uselist=False, cascade="all, delete-orphan")


class DailyPnL(Base):
    __tablename__ = "daily_pnl"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    trade_id = Column(String(36), ForeignKey("simulated_trades.id"), unique=True, nullable=False)
    symbol = Column(String(32), index=True, nullable=False)
    trade_date = Column(Date, index=True, nullable=False)
    strategy_type = Column(String(32), index=True, nullable=False)
    
    gross_pnl = Column(Float, nullable=False)
    brokerage = Column(Float, default=0.0)
    stt = Column(Float, default=0.0)
    exchange_charges = Column(Float, default=0.0)
    sebi_charges = Column(Float, default=0.0)
    stamp_duty = Column(Float, default=0.0)
    gst = Column(Float, default=0.0)
    slippage = Column(Float, default=0.0)
    total_costs = Column(Float, nullable=False)
    
    net_pnl = Column(Float, nullable=False)
    capital_allocated = Column(Float, default=150000.0)
    net_pnl_pct = Column(Float, nullable=False)
    data_provenance = Column(String(16), default="BACKTESTED")
    
    greeks_json = Column(Text, nullable=True)
    cost_breakdown_json = Column(Text, nullable=True)

    trade = relationship("SimulatedTrade", back_populates="pnl")


class ArbitrageSignal(Base):
    __tablename__ = "arbitrage_signals"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    symbol = Column(String(32), index=True, nullable=False)
    detected_at = Column(DateTime, default=datetime.utcnow)
    signal_type = Column(String(32), nullable=False) # PARITY_CONVERSION, PARITY_REVERSAL, CASH_CARRY
    strike = Column(Float, nullable=True)
    theoretical_value = Column(Float, nullable=False)
    observed_value = Column(Float, nullable=False)
    deviation = Column(Float, nullable=False)
    net_profit_potential = Column(Float, nullable=False)
    details_json = Column(Text, nullable=True)
