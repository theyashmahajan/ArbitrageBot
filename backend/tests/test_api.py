import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"


def test_list_instruments(client):
    response = client.get("/api/instruments")
    assert response.status_code == 200
    symbols = [inst["symbol"] for inst in response.json()]
    assert "NIFTY" in symbols
    assert "BANKNIFTY" in symbols
    assert "SENSEX" in symbols


def test_get_heatmap(client):
    response = client.get("/api/heatmap/NIFTY/2026/8")
    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "NIFTY"
    assert data["year"] == 2026
    assert data["month"] == 8
    assert len(data["days"]) >= 28
    assert "summary" in data


def test_get_equity_curve(client):
    response = client.get("/api/equity-curve/NIFTY?strategy=SHORT_STRADDLE")
    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "NIFTY"
    assert len(data["equity_curve"]) > 0


def test_get_strategy_stats(client):
    response = client.get("/api/stats/NIFTY?strategy=SHORT_STRADDLE")
    assert response.status_code == 200
    data = response.json()
    assert "scorecard" in data
    assert data["scorecard"]["total_trades"] > 0
    assert "win_rate_pct" in data["scorecard"]


def test_arbitrage_parity_scan(client):
    response = client.get("/api/arbitrage/parity/NIFTY")
    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "NIFTY"
    assert len(data["strikes"]) > 0


def test_custom_backtest(client):
    payload = {
        "symbol": "NIFTY",
        "strategy_type": "SHORT_STRADDLE",
        "start_date": "2025-01-01",
        "end_date": "2025-06-30",
        "capital_allocated": 150000.0,
        "stop_loss_pct": 0.30
    }
    response = client.post("/api/backtest/run", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["scorecard"]["total_trades"] > 0
    assert len(data["equity_curve"]) > 0
