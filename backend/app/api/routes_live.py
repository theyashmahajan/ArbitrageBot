from typing import Dict, Any, Optional
from pydantic import BaseModel
from fastapi import APIRouter, Query

from backend.app.engine.simulation_engine import live_simulator

router = APIRouter(prefix="/api", tags=["Live Simulation & Compliance"])

class TickRequest(BaseModel):
    delta_move: float = 0.0

@router.get("/live/status")
def get_live_status():
    """
    Get current market simulation status, today's open positions, and live mark-to-market.
    """
    return live_simulator.get_status()


@router.post("/live/tick")
def trigger_live_tick(req: TickRequest):
    """
    Trigger a simulated price tick to observe real-time MTM and Greeks updates.
    """
    return live_simulator.simulate_tick(req.delta_move)


@router.get("/compliance/disclosures")
def get_regulatory_disclosures():
    """
    Retrieve official SEBI compliance disclosures, retail options risk statistics, and methodology safeguards.
    """
    return {
        "platform_nature": "Paper-Trading Simulation & Quantitative Analytics Platform",
        "standing_disclaimer": "Simulated / paper trading — no real trades or orders placed with any broker.",
        "past_performance_notice": "Past performance, including simulated backtested and forward paper performance, does not guarantee future results.",
        "provenance_policy": {
            "LIVE_PAPER": "Forward simulated daily in near-real-time at market open (09:20) and market close (15:15).",
            "BACKTESTED": "Computed point-in-time from historical data with zero look-ahead bias.",
            "rule": "LIVE_PAPER and BACKTESTED records are strictly labeled and never blended into an undated claim."
        },
        "sebi_retail_fo_study": {
            "headline": "SEBI Study on Individual F&O Traders in India (FY22 - FY26)",
            "statistic": "9 out of 10 individual traders in equity F&O segment incur net financial losses.",
            "aggregate_loss_3yr": "Over ₹1.8 lakh crore lost by retail traders over 3 years.",
            "options_share": "Options segment responsible for ~92% of net retail losses.",
            "key_takeaway": "Short volatility / straddle strategies have substantial tail risk and can suffer large losses during sharp market moves or black swan events."
        },
        "pricing_methodology": {
            "model": "Black-76 model for European options on index futures",
            "cost_schedule": "Budget 2026 compliant (0.15% STT on options sell side, 18% GST on brokerage & exchange fees, ₹20/order brokerage, and slippage haircut)."
        }
    }
