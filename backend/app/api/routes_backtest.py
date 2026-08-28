from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.data.database import get_db
from backend.app.engine.backtester import BacktestRequest, BacktestResponse, run_custom_backtest

router = APIRouter(prefix="/api/backtest", tags=["Backtester"])

@router.post("/run", response_model=BacktestResponse)
def execute_backtest(
    req: BacktestRequest,
    db: Session = Depends(get_db)
):
    """
    Run an on-demand backtest with custom parameters (symbol, strategy, date range, stop-loss, slippage).
    """
    try:
        res = run_custom_backtest(req, db)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Backtest execution failed: {str(e)}")
