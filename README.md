# QuantIndex India — Index Options Strategy Simulator & Arbitrage Radar

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Python](https://img.shields.io/badge/Python-3.12-blue.svg?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg?style=flat&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6.svg?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0+-646CFF.svg?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC.svg?style=flat&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-16%2F16%20Passing-brightgreen.svg?style=flat&logo=pytest&logoColor=white)](backend/tests/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

An institutional-grade quantitative options strategy simulation, paper-trading analytics, and arbitrage radar platform designed specifically for **Indian benchmark index derivatives** (Nifty 50, Bank Nifty, BSE Sensex, FinNifty, and Midcap Nifty).

---

## 🌟 Key Features

### 1. 🧪 Volatility Strategy Lab (Straddle & Strangle Simulator)
- **Flagship Intraday Lifecycle:** Simulates 9:20 AM IST entry $\to$ 3:15 PM IST exit across thousands of trading sessions.
- **Strategies Supported:** ATM Short Straddle, ATM Long Straddle, OTM Short Strangle ($\pm 1\%$), and OTM Long Strangle.
- **Structural Symmetry:** Side-by-side Short vs. Long Straddle comparison demonstrating why options trading is zero-sum before costs and highlighting the trade-off between Theta collection and Tail Risk (Negative Gamma).
- **Supported Universe:**
  - **NIFTY 50** (NSE, Lot Size 65, Strike Step 50, Tuesday Weekly)
  - **BANK NIFTY** (NSE, Lot Size 30, Strike Step 100, Monthly Expiry)
  - **BSE SENSEX** (BSE, Lot Size 20, Strike Step 100, Thursday Weekly)
  - **FINNIFTY** & **MIDCPNIFTY**

### 2. 📅 Interactive Calendar Heatmap
- **GitHub-Contribution-Style Matrix:** Arranged in Monday–Friday calendar weeks with month-to-month navigation (2024 to 2026+).
- **Diverging P&L Color Scale:** Deep Green (Large Gain) $\to$ Light Green $\to$ Neutral Flat $\to$ Light Red $\to$ Deep Red (Tail Loss).
- **Data Provenance Tagging:** Strict visual demarcation between `LIVE_PAPER` (live pulsing emerald badge) and `BACKTESTED` (hatched pattern). No silent blending of simulated history with forward records.
- **Trade Inspector Drawer:** Click any calendar day to inspect:
  - Step-by-step 9:20 AM Entry vs 3:15 PM Exit prices & fills.
  - Itemized Tax & Cost Receipt (Budget 2026 STT 0.15%, 18% GST, Brokerage ₹20, Exchange charges, Slippage).
  - Analytical Greeks at Entry (Delta, Daily Theta per lot, Vega, Implied Volatility).
  - Dynamic Payoff Diagram with Lower & Upper Breakeven points ($K \pm \text{Premium}$).

### 3. ⚡ Arbitrage Radar (True Arbitrage & Cash-and-Carry)
- **Put-Call Parity Scanner:** Real-time option chain scanner evaluating the parity law:
  $$C - P = e^{-rT}(F - K)$$
  Flags **Conversion Arbitrage** ($C - P > \text{synthetic}$) and **Reversal Arbitrage** ($C - P < \text{synthetic}$) when deviations exceed transaction cost hurdles.
- **Cash-and-Carry Basis Tracker:** Computes theoretical fair carry value:
  $$F_{\text{fair}} = S \cdot e^{(r - q)T}$$
  Tracks Spot vs. Futures spread, basis deviations, and annualized carry yield % over time.
- **Educational Guide:** Clear quantitative explanation of structural arbitrage vs. directional volatility trades.

### 4. 📊 Custom Strategy Backtester
- Run custom point-in-time backtests with zero lookahead bias.
- Configurable parameters: Date ranges, Intraday Stop Loss %, Slippage haircut, Brokerage fees, Capital allocation.
- Outputs dynamic risk scorecards, cumulative equity curves with underwater drawdown charts, and full session trade logs.

### 5. 🛡️ Radical Honesty & SEBI Compliance Center
- Prominent disclaimers: Paper-trading simulation — no real capital at risk.
- Highlights official SEBI research: **93% of retail individual traders lose money in Indian equity F&O**, with options accounting for ~92% of losses.
- Transparent mathematical formulas and full audit trail.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Core["Quant & Pricing Engine (Python 3.12)"]
        B76["Black-76 European Futures Option Pricer"]
        GREEKS["Analytical Greeks (Delta, Gamma, Theta, Vega)"]
        IV["Newton-Raphson & Brent IV Solver"]
        COST["Budget 2026 Regulatory Cost Engine (STT, GST, Fees)"]
        CAL["NSE & BSE Trading Calendar & Expiry Resolver"]
    end

    subgraph Strategies["Strategy & Simulation Layer"]
        STRAD["Short & Long Straddles (ATM CE + PE)"]
        STRANG["Short & Long Strangles (OTM CE + PE)"]
        PARITY["Put-Call Parity Option Chain Scanner"]
        BASIS["Cash-and-Carry Basis Tracker"]
        BT["Zero-Lookahead Backtesting Engine"]
    end

    subgraph DB["Storage Layer (SQLite / SQLAlchemy)"]
        INST[Instruments Table]
        TRADES[Simulated Trades Table]
        PNL[Daily PnL Table]
        SIGS[Arbitrage Signals Table]
    end

    subgraph API["FastAPI REST & Live Simulation API"]
        EP_HEATMAP["/api/heatmap (Month & Year Matrices)"]
        EP_TRADES["/api/trades (Day Detail & Cost Breakdown)"]
        EP_EQUITY["/api/equity-curve & /api/stats (Risk Scorecards)"]
        EP_RADAR["/api/arbitrage/parity & /api/arbitrage/basis"]
        EP_BT["/api/backtest/run (Custom Backtest Runner)"]
        EP_LIVE["/api/live/status & /api/live/tick"]
    end

    subgraph UI["Institutional Quantitative Web Terminal (React + Vite + Tailwind)"]
        DASH["Strategy Lab: Heatmap + Equity Curve + Stat Cards"]
        INSPECT["Trade Inspector Modal (Payoff + Cost Receipt + Greeks)"]
        RADAR_UI["Arbitrage Radar (Option Chain Scanner + Basis Chart)"]
        BT_UI["Interactive Strategy Builder & Custom Backtester"]
        COMP_UI["Compliance & Integrity Center (SEBI Risk Disclosures)"]
    end

    Core --> Strategies
    Strategies --> DB
    DB --> API
    API --> UI
```

---

## 📁 Repository Structure

```
ArbitrageBot/
├── backend/
│   ├── app/
│   │   ├── main.py                      # FastAPI app entrypoint, CORS, lifespan startup
│   │   ├── core/
│   │   │   ├── pricing/
│   │   │   │   ├── black76.py           # Black-76 pricer, Greeks & IV solver
│   │   │   │   └── strike_utils.py      # Strike snapping & ATM/OTM calculation
│   │   │   ├── cost_model.py            # Budget 2026 STT (0.15%), GST (18%), slippage
│   │   │   ├── calendar.py              # NSE/BSE holiday calendar & expiry rules
│   │   │   ├── risk_metrics.py          # Sharpe, Sortino, Calmar, Max DD, Tail Ratio
│   │   │   └── strategies/
│   │   │       ├── base.py              # Abstract base strategy
│   │   │       ├── straddle.py          # Short & Long Straddle logic
│   │   │       ├── strangle.py          # Short & Long Strangle logic
│   │   │       └── arbitrage.py         # Put-Call Parity & Cash-and-carry tracker
│   │   ├── data/
│   │   │   ├── database.py              # SQLite/SQLAlchemy connection
│   │   │   ├── models.py                # Database models
│   │   │   └── seed_data.py             # Realistic multi-regime historical seed (2024-2026)
│   │   ├── engine/
│   │   │   ├── backtester.py            # Custom backtest engine
│   │   │   └── simulation_engine.py     # Live simulation clock & intraday MTM
│   │   └── api/
│   │       ├── routes_heatmap.py        # Calendar heatmap endpoints
│   │       ├── routes_trades.py         # Day-level trade inspection
│   │       ├── routes_analytics.py      # Equity curves & scorecards
│   │       ├── routes_arbitrage.py      # Parity scanner & basis history
│   │       ├── routes_backtest.py       # Custom backtester runner
│   │       └── routes_live.py           # Live status & compliance disclosures
│   ├── tests/                           # 16 unit & integration tests (100% passing)
│   │   ├── test_black76.py
│   │   ├── test_cost_model.py
│   │   ├── test_strategies.py
│   │   └── test_api.py
│   └── requirements.txt
│
└── frontend/                            # React + TypeScript + Vite + Tailwind CSS
    ├── src/
    │   ├── components/
    │   │   ├── layout/Header.tsx        # Top bar with IST clock, ticker, SEBI banner
    │   │   ├── heatmap/                 # Calendar Heatmap & Month Summary
    │   │   ├── analytics/               # Stat Cards, Equity Curve & Drawdown Chart
    │   │   ├── trade_inspector/         # Trade Modal, Payoff Chart & Tax Receipt
    │   │   ├── arbitrage/               # Parity Scanner & Basis Tracker
    │   │   ├── backtester/              # Custom Backtest Form & Results
    │   │   └── compliance/              # SEBI Risk Disclosures & Charter
    │   ├── services/api.ts              # Typed API client
    │   ├── types/index.ts               # TypeScript interfaces
    │   ├── utils/                       # Currency formatters & color scales
    │   ├── App.tsx                      # Main application component
    │   └── index.css                    # Dark terminal quantitative design system
    ├── index.html
    ├── vite.config.ts
    ├── tailwind.config.js
    └── package.json
```

---

## ⚡ Quickstart Guide

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** & **npm**

---

### 1. Start the Backend API Server

```bash
# Clone the repository
git clone https://github.com/theyashmahajan/ArbitrageBot.git
cd ArbitrageBot

# Install Python dependencies
pip install -r backend/requirements.txt

# Run backend server
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
The FastAPI backend will start on **http://127.0.0.1:8000**.
- Interactive Swagger API Documentation: **http://127.0.0.1:8000/docs**

---

### 2. Start the Frontend Web Application

Open a second terminal window:

```bash
cd ArbitrageBot/frontend

# Install frontend dependencies
npm install

# Start Vite development server
npm run dev
```
Open **http://127.0.0.1:5173/** in your browser.

---

### 3. Run Automated Tests

To run the complete test suite (Black-76 math, Greeks, IV solver, cost models, strategies, and API endpoints):

```bash
python -m pytest backend/tests -v
```

---

## 📐 Mathematical Formulas

### Black-76 European Futures Option Pricing
$$d_1 = \frac{\ln(F/K) + (\sigma^2/2)T}{\sigma\sqrt{T}}, \quad d_2 = d_1 - \sigma\sqrt{T}$$
$$\text{Call} = e^{-rT}[F \cdot N(d_1) - K \cdot N(d_2)]$$
$$\text{Put} = e^{-rT}[K \cdot N(-d_2) - F \cdot N(-d_1)]$$

### Put-Call Parity (Option Chain Mispricing)
$$C - P = e^{-rT}(F - K)$$

### Cash-and-Carry Basis (Fair Futures Value)
$$F_{\text{fair}} = S \cdot e^{(r - q)T}$$

---

## ⚖️ Indian Regulatory Cost Model (Budget 2026 Compliant)

| Charge | Rate | Application |
| :--- | :--- | :--- |
| **STT (Options)** | **0.15%** of premium | Sell side only (raised from 0.10% on 1 April 2026) |
| **STT (Futures)** | **0.05%** of turnover | Sell side only (raised from 0.02%) |
| **Exchange Charges** | ~0.0505% (NSE) / ~0.005% (BSE) | Premium turnover |
| **GST** | 18% | Applied on (Brokerage + Exchange turnover charges) |
| **Brokerage** | Flat ₹20 per executed leg | Standard discount brokerage rate |
| **SEBI Turnover Fee** | ₹10 per crore (0.0001%) | Premium turnover |
| **Stamp Duty** | 0.003% | Buy legs only |
| **Slippage** | 25 bps (0.25%) | Bid-ask half-spread friction |

---

## 📜 Disclaimer & Legal Notice

This software is for **educational, simulation, and research purposes only**. It does not constitute financial, investment, legal, or tax advice. No real trades or orders are placed with any stockbroker or exchange. Short options strategies carry substantial tail risk, including potentially unlimited losses on naked short legs. Past performance, whether simulated or backtested, does not guarantee future market results.
