import os
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Ensure app package is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from backend.app.data.database import Base, engine, SessionLocal
from backend.app.data.seed_data import seed_database
from backend.app.api.routes_heatmap import router as heatmap_router
from backend.app.api.routes_trades import router as trades_router
from backend.app.api.routes_analytics import router as analytics_router
from backend.app.api.routes_arbitrage import router as arbitrage_router
from backend.app.api.routes_backtest import router as backtest_router
from backend.app.api.routes_live import router as live_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure database schema is created and seeded
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, force_reseed=False)
    finally:
        db.close()
    yield
    # Shutdown logic if any

app = FastAPI(
    title="India Index Options Strategy Simulator & Arbitrage Radar",
    description="Quantitative strategy simulation, paper trading analytics, and arbitrage scanner for Indian index derivatives.",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(heatmap_router)
app.include_router(trades_router)
app.include_router(analytics_router)
app.include_router(arbitrage_router)
app.include_router(backtest_router)
app.include_router(live_router)

@app.get("/")
def root():
    return {
        "status": "online",
        "app": "India Index Options Strategy Simulator & Arbitrage Radar",
        "version": "1.0.0",
        "docs_url": "/docs",
        "environment": "Simulation & Paper Trading"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
