# Architecture & Implementation Plan
## India Index Options — Strategy Simulator & Paper-Trading Analytics Platform

**Document status:** Proposed architecture — v0.1
**Prepared:** 29 August 2026
**Scope:** Paper-trading simulation, analytics, and (later, gated) real-signal/execution roadmap for Indian index derivatives (Nifty 50, Bank Nifty, Sensex; extensible to FinNifty, Midcap Nifty, Bankex)
**Not covered:** This document is engineering/product architecture, not legal, tax, or investment advice. Section 4 flags regulatory considerations for you to take to a securities lawyer before any paid, claims-based tier goes live.

Throughout this document the product is referred to generically as "the Platform" — naming/branding is a decision for you.

---

### Table of Contents

0. Read This First — Two Things That Shape Everything Below
1. Product Vision & Scope
2. Strategy & Quant Design
3. Data Strategy — Sourcing & Track-Record Integrity
4. Regulatory & Compliance Landscape (India)
5. System Architecture
6. Data Model
7. API Design
8. Frontend / UX Design
9. Tech Stack Recommendation
10. Implementation Roadmap
11. Team & Skills Needed
12. Cost Estimate
13. Key Risks & Mitigations
14. Appendix A — Core Formulas
15. Appendix B — Glossary
16. Disclaimer

---

## 0. Read This First — Two Things That Shape Everything Below

**"Call + Put, same strike" is a straddle. It is not arbitrage.**

Buying a call and a put at the same strike and expiry is a *long straddle*. Selling both is a *short straddle*. Either way, it's a directional bet on how much the index moves — win big on a big move (long) or win small-and-often while the market stays quiet (short). Arbitrage is a different animal entirely: it means locking in a profit from a pricing gap between two related instruments, with close to zero market risk — for example, when the observed call and put prices violate put-call parity, or when a futures contract trades away from its fair value relative to the spot index (cash-and-carry). Those genuinely exist in Nifty/Bank Nifty/Sensex derivatives (Section 2.9 gives them their own module), and this is what India's actual "arbitrage funds" run — usually for modest, low-single-digit-to-mid-single-digit annualized returns, not the outsized "always positive" story.

**"Always positive by month-end" is the exact trap that has cost Indian retail options traders the most money.**

A short straddle profits when the index stays near the strike, which is most days — so it *can* string together a long run of green days. That's precisely the danger: a naked short call has no ceiling on loss, and a naked short put can lose heavily before the index floors at zero, so one sharp move (a Budget-day surprise, a geopolitical headline, a global risk-off day) can erase weeks or months of accumulated premium in a single session. SEBI's own research on individual F&O traders backs this up directly and consistently across every study it has published:

| Study period | Individual traders who lost money | Aggregate net loss |
|---|---|---|
| FY22 (Jan 2023 study) | 89% | — |
| FY22–FY24 (Sept 2024 study) | 93% | > ₹1.8 lakh crore over 3 years |
| FY25 (mid-2025 study) | 91%+ | ~₹1.05–1.12 lakh crore |
| FY26 (most recent study) | ~90% ("nine in ten") | ₹91,685 crore, with **options** responsible for ~92% of the damage |

None of this rules out building what you're describing — it means the simulator has to model that tail risk honestly (the red days on the heatmap are the point, not a bug to hide) and the marketing can never say "guaranteed" or "risk-free." That's also a hard legal line in India, not just good practice — see Section 4.

**One competitive-reality check.** You mentioned nobody doing this is India-based — worth knowing that several Indian platforms already operate in adjacent territory (Sensibull, Opstra/Definedge, Zerodha's Streak, Quantsapp, AlgoTest, and others do options analytics, strategy backtesting, or rule-based automation for Indian retail traders). Your differentiation is less "first Indian player" and more **radical honesty about live-vs-backtested performance and tail risk** — which, given how many SEBI enforcement actions target exactly the opposite behavior (Section 4.2), is a genuinely defensible moat, not just a compliance checkbox.

**One interpretation call — flag it if I've read you wrong.** I'm reading "select stock this... user take both at the end of the day, how much loss or profit happens" as a *same-day, intraday* trade: enter the ATM straddle shortly after the market opens, square it off before the close, one realized P&L per trading day, feeding one heatmap cell per day. That's the flagship mode this plan is built around, with a "positional" (multi-day, held to actual expiry) mode as a configurable option for later — not the default.

---

## 1. Product Vision & Scope

### 1.1 One-line description

A platform that runs a fully-specified, rules-based options strategy (short/long straddle or strangle) on Indian benchmark indices every trading day, shows the real entry/exit prices and resulting P&L, visualizes the results as a calendar heatmap and equity curve, and — once a genuine, honestly-labeled track record exists — offers a subscription tier with deeper analytics, and eventually (gated behind real compliance work) real signals or automated execution.

### 1.2 MVP scope

| In scope (Phase 1–2) | Out of scope for now |
|---|---|
| Paper trading simulation — no real money, no real orders placed anywhere | Real-money automated execution for subscribers |
| Nifty 50, Bank Nifty, Sensex (config-driven, extensible) | Individual stock options (single-stock F&O) |
| Daily intraday short/long straddle & strangle, ATM-centered | Multi-leg exotics (iron condor, ratio spreads, calendars) — Phase 2+ |
| Calendar heatmap (month + year view) and equity curve | Sub-second/tick-level live P&L ticking |
| Historical backtest (clearly labeled) **and** live-forward paper trading (clearly labeled), never blended silently | Blended, unlabeled "track record" claims |
| Public track-record pages for credibility/marketing | Return projections or performance guarantees anywhere in copy |
| Arbitrage Radar (parity + cash-carry scanner, informational) | Executing on arbitrage signals |
| Subscription paywall for deeper analytics/history | Personalized advice or RA/IA-regulated recommendations |

### 1.3 User journey

1. Visitor lands on a public page showing the live heatmap and equity curve for at least one index (free, real-time-updated, both green and red days visible).
2. Visitor explores day-level detail (actual entry/exit prices, cost breakdown) — this transparency *is* the trust-building mechanism.
3. Visitor signs up for a free tier (limited history/instruments) or paid tier (full history, all instruments, Arbitrage Radar, downloadable data).
4. Only much later, gated behind Section 4's compliance work: a paid "signals" or "auto-trade" tier.

### 1.4 Non-goals for Phase 1

No custody of anyone's money or broker credentials. No claims of guaranteed, assured, or "always positive" returns anywhere in the product or marketing. No personalized recommendations to any specific individual.

---

## 2. Strategy & Quant Design

### 2.1 Instrument universe

| Index | Exchange | Style | Weekly expiry* | Monthly expiry* | Lot size* |
|---|---|---|---|---|---|
| Nifty 50 | NSE | European, cash-settled | Tuesday | Last Tuesday | 65 |
| Bank Nifty | NSE | European, cash-settled | None (discontinued) | Last Tuesday | 30 |
| Sensex | BSE | European, cash-settled | Thursday | Last Thursday | 20 |
| FinNifty | NSE | European, cash-settled | None | Monthly | 60 |
| Midcap Nifty | NSE | European, cash-settled | None | Monthly | 120 |

*\*Important:* SEBI consolidated weekly index-options expiries in late 2024 (one weekly benchmark index per exchange), which is why NSE kept only Nifty 50 weekly and BSE kept only Sensex weekly, and Bank Nifty's weekly contract was discontinued. Lot sizes are revised periodically by NSE/BSE to keep contract notional within SEBI's preferred band (most recently in January 2026). **Build this as data, not code** — an `instrument_calendar` reference table your ops process updates whenever an exchange circular changes it, never a hardcoded weekday or lot size inside the strategy engine. Verify current values against NSE/BSE contract specifications before going live; the numbers above are current as of this writing but this is exactly the kind of thing that moves.

### 2.2 Reference price & ATM strike selection

- Use the **futures price**, not raw spot, as the reference for ATM strike selection. Since index options are cash-settled, the futures price cleanly embeds the cost-of-carry/dividend adjustment, avoiding a common error of comparing strikes to spot when there's a material spot-futures basis.
- ATM strike = the strike nearest the reference futures price, snapped to the index's strike interval (commonly 50 for Nifty, 100 for Bank Nifty and Sensex — verify current intervals, these also drift with index level).
- **Entry reference time:** configurable; suggested default 9:20–9:25 AM IST (skips the volatile opening minutes).
- **Exit reference time:** configurable; suggested default 3:15–3:20 PM IST (ahead of closing-auction volatility and most brokers' MIS auto-square-off).

### 2.3 Supported strategy modules

All of the below are configuration, not separate codebases — direction and width are parameters:

- **Short Straddle** (default — matches the "sell theta" narrative you described)
- **Long Straddle**
- **Short Strangle** (configurable OTM width, e.g. ±1%, ±2% from ATM)
- **Long Strangle**

Running both a short and a long version of the same trade on the same day, side by side, is a strong honesty feature: it visually demonstrates that one side's gain is structurally the other side's loss, which undercuts any "always positive" framing before a user even has to be told.

### 2.4 Daily trade lifecycle

1. **Pre-market:** confirm today is a trading day (holiday calendar), resolve the active expiry and strike interval from `instrument_calendar`.
2. **Entry (T_entry):** fetch futures LTP → compute ATM strike K → fetch CE(K) and PE(K) LTP → record entry prices, entry credit/debit, and an estimated capital requirement → persist as an open position.
3. **Intraday (optional, v2 stretch feature):** monitor for a stop-loss/profit-target trigger (e.g., square off early if combined premium moves by X%). MVP holds to the exit time regardless.
4. **Exit (T_exit):** fetch CE(K)/PE(K) LTP again → compute gross P&L → apply the real cost model (Section 2.7) → compute net P&L → persist as a closed trade + daily P&L record.
5. **Post-market:** update the cumulative equity curve, update the day's heatmap cell, (later) push a summary notification.

A secondary **positional mode** (hold to actual weekly/monthly expiry rather than same-day square-off) can reuse the same engine — the only real difference is that the "exit" step uses either a live LTP on the expiry date or, if that strike has gone illiquid, the Black-76 theoretical value (Section 2.5) as a documented fallback.

### 2.5 Pricing engine

Nifty, Bank Nifty, and Sensex options are European-style and cash-settled, with a liquid corresponding futures contract — so **Black-76 on the futures price** is the natural reference model (cleaner than spot-based Black-Scholes since it avoids separately estimating a dividend yield).

```
Inputs: F (futures price), K (strike), T (years to expiry), r (risk-free rate), σ (implied vol)

d1 = [ln(F/K) + (σ²/2)·T] / (σ·√T)
d2 = d1 − σ·√T

Call = e^(−r·T) · [F·N(d1) − K·N(d2)]
Put  = e^(−r·T) · [K·N(−d2) − F·N(−d1)]
```

Reference implementation:

```python
from scipy.stats import norm
import numpy as np

def black76_price(F, K, T, r, sigma, option_type="call"):
    """Reference Black-76 pricer for European options on a futures price.
    F: futures price, K: strike, T: years to expiry,
    r: continuously-compounded risk-free rate, sigma: annualized implied vol.
    """
    d1 = (np.log(F / K) + 0.5 * sigma**2 * T) / (sigma * np.sqrt(T))
    d2 = d1 - sigma * np.sqrt(T)
    discount = np.exp(-r * T)
    if option_type == "call":
        return discount * (F * norm.cdf(d1) - K * norm.cdf(d2))
    return discount * (K * norm.cdf(-d2) - F * norm.cdf(-d1))
```

Uses for this engine:
- Sanity-checking or filling in for stale/wide quotes on illiquid strikes
- Computing Greeks (Delta, Gamma, Theta, Vega) for the risk dashboard
- Backing out implied volatility from an observed premium (numerically invert the formula, e.g. Newton-Raphson or Brent's method) — every serious options screen has an IV column
- Powering the Arbitrage Radar (Section 2.9)

### 2.6 P&L formulas

**Short straddle, held to literal expiry** (payoff form — useful for the positional mode and for intuition):

```
Entry credit = Call_entry + Put_entry
Payoff to seller at expiry = Entry credit − |Spot_expiry − K|
Breakevens = K ± Entry credit
```

This makes the asymmetry explicit: max profit is capped at the entry credit (when the index lands exactly on K), but loss grows without limit as the index moves away from K in either direction.

**Same-day mark-to-market (the MVP's primary path):**

```
Gross P&L (short) = (Call_entry + Put_entry) − (Call_exit + Put_exit)
Gross P&L (long)  = (Call_exit + Put_exit) − (Call_entry + Put_entry)
Net P&L = Gross P&L − Total transaction costs (Section 2.7)
```

This uses actually-observed exit LTPs rather than a model assumption — the most defensible approach for a platform whose entire pitch is "this is real."

### 2.7 Realistic cost model

This is the section most "always positive" narratives conveniently skip. Costs materially change the picture for a strategy that's collecting relatively small premiums many times over:

| Cost component | Current rate (verify before relying on it) | Notes |
|---|---|---|
| Brokerage | Broker-specific — flat (e.g. ~₹20/order) or ₹0 for some discount brokers | Config per broker |
| STT (options, sell side only) | **0.15%** of premium | Raised from 0.10%, effective 1 April 2026 (Union Budget 2026 / Finance Act 2026) |
| STT (futures, sell side only) | **0.05%** of contract value | Raised from 0.02%, same effective date |
| Exchange transaction charges | Exchange- and segment-specific | NSE and BSE price these independently and revise them — pull from the live circular, don't hardcode |
| SEBI turnover fee | Small, ad valorem | Revised occasionally |
| Stamp duty | Small, buy-side only, under the centralized 2019 regime | State-of-registration dependent rate |
| GST | 18% on (brokerage + exchange transaction charges) | Stable |
| Slippage / bid-ask half-spread | Not a formal charge, but real | Model as a configurable basis-point haircut on entry/exit fills |

**Design recommendation:** put all of this in a versioned `cost_schedule` table with an effective-date range per row, so a backtest correctly applies the STT rate that was actually in force on each historical date (e.g., a March 2026 backtest day should use 0.10%, not 0.15%) rather than one global constant. This is an easy, very common bug in backtesting systems and directly affects whether your demo track record is honest.

**Worked illustration (illustrative numbers only, not a live quote):** Short straddle on Nifty, lot size 65, call premium ₹120 + put premium ₹130 = ₹250 combined premium collected per unit → entry credit = ₹250 × 65 = ₹16,250 for one lot. STT on entry (both legs are sell-to-open) = 0.15% × ₹16,250 ≈ ₹24. That's before brokerage, exchange charges, GST, and slippage on both entry and exit — a realistic cost model routinely turns a "wins most days by a little" pattern into a much thinner net edge than the raw premium numbers suggest, which is exactly why showing it matters.

### 2.8 Margin / risk-capital estimation

Shorting a naked call and put is margin-intensive under NSE's SPAN + Exposure margin framework, and the required margin genuinely varies day to day with volatility — resist the temptation to hardcode a fixed percentage.

Recommended approach for MVP: let the operator configure a fixed **"capital allocated per day"** (e.g., ₹1,00,000) and express P&L as a % return on that allocated figure. This is simpler, avoids a false-precision margin number, and is arguably more honest for a paper-trading demo. Phase 2+ can graduate to calling a broker's published margin-calculator API, or approximating from NSE's daily SPAN risk-parameter files, once the extra engineering is justified by user demand for that level of realism.

### 2.9 Arbitrage Radar — the actual arbitrage module

This is where the platform can genuinely deliver on the word "arbitrage," correctly separated from the straddle simulator:

- **Put-Call Parity scanner:** for every strike (not just ATM) on each index, at regular intervals during market hours, compute the theoretical parity relationship (`C − P = e^(−r·T)·(F − K)` — see Appendix A) against observed bid/ask (not just LTP, since a real arbitrage needs tradeable prices), and flag deviations that exceed a transaction-cost threshold. In liquid index options these windows are usually captured by institutional/HFT desks in milliseconds — treat this as an educational/monitoring dashboard, not a claimed money-maker, and say so plainly in the UI.
- **Futures cash-and-carry basis tracker:** compute fair futures value (`F_fair = S·e^((r−q)·T)`, Appendix A) using an estimated index dividend yield and a suitable short-term rate, compare to the observed futures price, and chart the basis over time. This is genuinely informative content on its own — it shows when the cash-futures arbitrage window is unusually rich or cheap, which correlates with event-driven demand for leverage.

Present this as a clearly separate section in the UI from the straddle/strangle module — something like **"Arbitrage Radar"** (near risk-free, thin edge, capital-intensive) versus **"Volatility Strategy Lab"** (directional risk, bigger swings, real tail risk). That separation is the structural fix to the original conflation, not just a caveat in the fine print.

### 2.10 Risk & performance metrics (computed daily/weekly/monthly)

- Net P&L (₹ and % on allocated capital)
- Win rate (% of green days)
- Average win / average loss, and their ratio
- **Max single-day loss** — arguably the most important number for a short-vol strategy
- Max drawdown (peak-to-trough on the cumulative equity curve)
- A "tail ratio" (worst single day vs. average day) to visually communicate the asymmetry
- A Sharpe-like ratio (annualized mean/stdev of daily returns) — with a UI footnote that Sharpe famously understates the risk of short-volatility strategies, which can show a great Sharpe ratio for a long stretch right up until a single bad day. Worth surfacing honestly rather than leaning on the number to look better than the strategy is.

---

## 3. Data Strategy — Sourcing & Track-Record Integrity

### 3.1 Data sources (build an adapter pattern, not a hard dependency on one vendor)

| Source type | Examples | Good for | Watch-outs |
|---|---|---|---|
| Broker APIs | Zerodha Kite Connect, Upstox API, Angel One SmartAPI, Fyers API, Dhan API, ICICI Breeze | Live forward paper trading with real order-book prices | Needs an active demat account + a paid developer API subscription; rate limits; check redistribution terms |
| Specialized market-data vendors | TrueData, GlobalDataFeeds, and similar Indian intraday/historical options-data providers | Backtesting against real historical intraday option-chain ticks | Paid; check licensing terms explicitly before showing this data to your own subscribers |
| Exchange EOD archives | NSE F&O bhavcopy, BSE equivalent | Free, official, good for EOD-level backtests and cross-checks | EOD only — can't reconstruct a specific 9:20/3:15 intraday snapshot from this alone; formats and access details shift periodically, so the adapter should tolerate schema drift |
| SEBI's evolving research-data policy | The draft "Policy for Sharing Data for Research/Analysis" updating SEBI's 2018 policy | Possible future avenue for research-oriented access | Still maturing as of 2026 — a bonus, not a Phase 1 dependency |

### 3.2 The Live-vs-Backtested labeling rule

This is one of the most important integrity decisions in the whole plan, because "show a track record so people trust and subscribe" is the actual business model — and a track record that quietly mixes backtested and live results is both a trust problem and, per Section 4, a regulatory one.

- Every P&L record carries a `data_provenance` field: `LIVE_PAPER` (collected in near-real-time on the day it represents) or `BACKTESTED` (computed after the fact from historical data).
- The heatmap and every summary statistic visually distinguish the two — e.g. a "Live since [date]" marker/divider on the calendar, and a subtly different style (hatching, icon, badge) on backtested cells.
- **Never blend the two into one undated "track record" number.**
- Recommended sequence: run the backtest first so there's something credible to show on day one (clearly dated/labeled), and start live-forward paper trading simultaneously so the "real" track record begins accumulating immediately.

### 3.3 Data quality & bias safeguards

- **No look-ahead bias:** backtests may only use data that would have actually been observable at T_entry/T_exit — don't let end-of-day "settled" values leak backward into the entry snapshot.
- **Calendar awareness:** exchange holidays, special sessions, and expiry-day shifts are handled via the `instrument_calendar` table (Section 2.1), never hardcoded weekday logic.
- **Missing/stale-quote handling:** if the ATM option's LTP is stale at entry/exit time, fall back to a documented rule (best bid/ask midpoint, or the Black-76 theoretical value using the last known IV) and **flag** the record as a fallback so it's auditable — never silently substitute a number.
- **Survivorship/cherry-picking discipline:** precommit to the instrument/strategy combinations before seeing results, and once live, publish all of them — not only the one that happened to look best.

---

## 4. Regulatory & Compliance Landscape (India)

*This section is informational, based on publicly available SEBI/NSE/BSE material as of August 2026 — not legal advice. Have a securities lawyer review anything before it goes live with real money or paid claims attached.*

### 4.1 Paper trading / education / simulation — the lowest-friction path

No money changes hands based on the trades themselves, and you're not managing anyone's capital or directing what to do with it. The real exposure at this stage is marketing-claims risk. SEBI has taken large, public enforcement action against exactly this kind of claim:

- **October 2023:** SEBI banned a popular YouTuber ("Baap of Chart") from the securities market and imposed a **₹17.2 crore** penalty for selling trading courses with claims of assured returns and 200–300% profit targets, specifically built around Bank Nifty trading.
- **2026:** SEBI acted against Telegram channels selling paid subscription plans (₹2,000–₹25,000) offering Nifty, Bank Nifty, and stock-options trading calls, for operating as unregistered investment advisers/research analysts and disseminating misleading claims of assured returns and low-risk profits.

Practical takeaway: never use "always profitable," "guaranteed," or "risk-free" anywhere in the product or its marketing — show the red days prominently on the same heatmap as the green ones. A heatmap that's suspiciously all-green will also just look fake to any experienced trader, so this is good marketing discipline as well as compliance.

### 4.2 Publishing real recommendations for a fee — a different regulatory track

If a later phase moves from "here's our own paper-trading demo" to "here's today's trade, go place it yourself" for paying subscribers, that crosses into **SEBI (Research Analysts) Regulations, 2014** and/or **SEBI (Investment Advisers) Regulations, 2013** territory. SEBI has explicitly stated that sharing live, real-time buy/sell calls or trading strategies with the public — even just software surfacing data-driven signals — is treated as advisory activity requiring registration; "we're just showing data" is a thinner shield than it sounds once the platform is effectively telling someone which trade to take today. If you pursue this, plan for either SEBI RA/IA registration, a partnership/white-label arrangement under an already-registered RA/IA, or staying strictly informational/educational without a "do this now" framing — and get a lawyer's opinion on which side of that line your specific UI actually falls on.

### 4.3 "Subscribe and we auto-trade for you" — the big one you mentioned wanting to build toward

This sits squarely inside **SEBI's retail algorithmic-trading framework** (circular SEBI/HO/MIRSD/MIRSD-PoD/P/2025/0000013, issued 4 February 2025; deadline deferred twice, now mandatorily effective **1 April 2026**). The structural point that matters most for your architecture:

- The framework makes the **stock broker the principal** for any algorithm. An independent platform cannot connect its own bot directly to subscribers' brokerage accounts and trade on their behalf.
- The algo must be developed/offered in partnership with a broker, registered and approved by the exchange, and every order it places must carry an **exchange-issued Algo ID** for full traceability.
- The broker — not the algo vendor — carries responsibility for monitoring and investor-grievance handling.

Practically, this phase means either becoming (or partnering with) a SEBI-registered stockbroker who empanels your strategy as an approved algo with the exchange, or integrating as an approved third-party algo provider under an existing broker's principal umbrella. That's a materially bigger undertaking than the paper-trading MVP — but the good news is that Phases 1–2 of this plan build essentially all the quant/data/UX infrastructure this phase would still need. What gets added later is the compliance/broker-partnership layer, not a rebuild of the tech.

*Side note:* SEBI has separately proposed extending Direct Market Access (DMA) to retail investors (a 2026 consultation paper, not yet finalized as of this writing) — worth tracking, since it's adjacent to this same "automation for retail" direction, but don't architect around a proposal that hasn't been finalized.

### 4.4 Data licensing

If redistributing exchange-sourced live or historical data to your own subscribers (as opposed to displaying only your own derived analytics), check the specific redistribution terms in NSE/BSE data policies and any vendor contracts — these are commercial licensing terms, not something to assume is free just because the data is visible on a public website.

### 4.5 Personal data handling

User accounts and subscriptions mean the **Digital Personal Data Protection Act, 2023 (DPDPA)** applies to how subscriber personal data, payment data, and usage data are collected, stored, and processed. Build consent flows and a privacy policy around this from day one.

### 4.6 Recommended standing disclosures

- A persistent "Simulated / paper trading — no real trades placed" banner on every P&L screen, for as long as that remains true.
- "Past performance, including simulated performance, does not guarantee future results" on the track-record and heatmap pages.
- Clear LIVE vs BACKTESTED tagging everywhere (Section 3.2).
- No return projections or targets anywhere in marketing copy.
- Once/if any registered status applies, a clear statement of who is SEBI-registered, in what capacity, and for what services.

---

## 5. System Architecture

### 5.1 High-level components

```mermaid
flowchart TD
    subgraph EXT["External Data Sources"]
        BRK["Broker APIs: Kite, Upstox, Angel One, Fyers"]
        VEND["Data Vendors: TrueData, GlobalDataFeeds"]
        NSEB["NSE and BSE EOD Bhavcopy"]
    end

    subgraph ING["Data Ingestion Layer"]
        ADAPT["Source Adapters"]
        SCHED["Scheduler: Entry and Exit Jobs"]
    end

    subgraph CORE["Quant and Simulation Core"]
        PRICE["Pricing Engine: Black-76, Greeks, IV"]
        STRAT["Strategy Simulation Engine"]
        ARB["Arbitrage Radar"]
        COST["Cost and Margin Model"]
        RISK["Risk and Performance Metrics"]
        BT["Backtest Engine"]
    end

    subgraph DATA["Storage"]
        TS[("Postgres plus TimescaleDB")]
        CACHE[("Redis Cache")]
    end

    subgraph APP["Application Layer"]
        API["REST API - FastAPI"]
        AUTH["Auth and Subscription Billing"]
    end

    subgraph WEB["Frontend"]
        DASH["Public Dashboard: Heatmap, Equity Curve"]
        ADMIN["Admin and Ops Console"]
    end

    BRK --> ADAPT
    VEND --> ADAPT
    NSEB --> ADAPT
    SCHED --> ADAPT
    ADAPT --> TS
    ADAPT --> CACHE
    TS --> PRICE
    CACHE --> PRICE
    PRICE --> STRAT
    PRICE --> ARB
    STRAT --> COST
    COST --> RISK
    STRAT --> TS
    ARB --> TS
    RISK --> TS
    BT --> TS
    TS --> API
    API --> AUTH
    API --> DASH
    API --> ADMIN
```

### 5.2 Component responsibilities

| Component | Responsibility |
|---|---|
| Source Adapters | Normalize every external data source into one internal schema; isolate the rest of the system from vendor-specific formats and changes |
| Scheduler | Trigger entry/exit jobs at configured times per instrument; own the trading-day/holiday calendar |
| Pricing Engine | Black-76 pricing, Greeks, IV solving; used for validation, fallbacks, and the Arbitrage Radar |
| Strategy Simulation Engine | Owns the daily trade lifecycle (Section 2.4) for every configured instrument × strategy combination |
| Arbitrage Radar | Independent scanner for parity and cash-carry mispricings; writes to its own signals table, never mixed with strategy P&L |
| Cost & Margin Model | Applies the versioned `cost_schedule` (Section 2.7) and capital-allocation logic (Section 2.8) |
| Risk/Performance Metrics | Rolls daily P&L up into win rate, drawdown, Sharpe-like ratio, etc. |
| Backtest Engine | Replays historical data through the same strategy logic used live, with strict point-in-time discipline |
| Time-Series DB | System of record for snapshots, trades, P&L, signals |
| Redis Cache | Live-price caching during market hours; job-queue broker as the system scales |
| REST API | Single interface the frontend and any future integrations consume |
| Auth & Billing | User accounts, subscription tiers, payment processing |
| Public Dashboard | Heatmap, equity curve, day-detail views, Arbitrage Radar |
| Admin/Ops Console | Data-quality monitoring, manual backtest triggers, fallback-record review |

### 5.3 Daily job sequence

```mermaid
sequenceDiagram
    participant S as Scheduler
    participant A as Source Adapter
    participant Q as Quant Engine
    participant D as Database
    participant U as Public Dashboard

    S->>A: Trigger entry job, around 9:20
    A->>A: Confirm trading day, resolve expiry and strike
    A->>D: Fetch futures LTP
    A->>Q: Compute ATM strike
    Q->>A: Request CE and PE LTP at strike
    A->>D: Store entry snapshot
    S->>A: Trigger exit job, around 3:15
    A->>D: Fetch same strike CE and PE LTP
    Q->>Q: Compute gross P and L
    Q->>Q: Apply cost model
    Q->>D: Store closed trade and daily P and L
    Q->>D: Update equity curve and heatmap cell
    U->>D: Query month heatmap and stats
    D->>U: Return data
```

---

## 6. Data Model

```mermaid
erDiagram
    INSTRUMENTS ||--o{ SIMULATED_TRADES : has
    INSTRUMENTS ||--o{ OPTION_SNAPSHOTS : has
    INSTRUMENTS ||--o{ INSTRUMENT_CALENDAR : has
    SIMULATED_TRADES ||--|| DAILY_PNL : produces
    USERS ||--o{ SUBSCRIPTIONS : has
    INSTRUMENTS ||--o{ ARBITRAGE_SIGNALS : has

    INSTRUMENTS {
        uuid id PK
        string symbol
        string exchange
        int lot_size
        int strike_interval
        date lot_size_effective_from
    }
    INSTRUMENT_CALENDAR {
        uuid id PK
        uuid instrument_id FK
        date trade_date
        boolean is_trading_day
        string active_expiry_type
        date expiry_date
    }
    OPTION_SNAPSHOTS {
        uuid id PK
        uuid instrument_id FK
        date trade_date
        timestamp snapshot_time
        numeric futures_price
        numeric strike
        numeric call_ltp
        numeric put_ltp
        numeric implied_vol
        string data_provenance
    }
    SIMULATED_TRADES {
        uuid id PK
        uuid instrument_id FK
        date trade_date
        string strategy_type
        numeric strike
        numeric entry_call_price
        numeric entry_put_price
        timestamp entry_time
        numeric exit_call_price
        numeric exit_put_price
        timestamp exit_time
        string data_provenance
    }
    DAILY_PNL {
        uuid id PK
        uuid trade_id FK
        numeric gross_pnl
        numeric total_costs
        numeric net_pnl
        numeric net_pnl_pct
        numeric capital_allocated
    }
    ARBITRAGE_SIGNALS {
        uuid id PK
        uuid instrument_id FK
        timestamp detected_at
        string signal_type
        numeric theoretical_value
        numeric observed_value
        numeric deviation
    }
    USERS {
        uuid id PK
        string email
        timestamp created_at
    }
    SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        string plan
        string status
        date renewed_at
    }
```

Reference DDL for the two most important tables:

```sql
CREATE TABLE instruments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol          TEXT NOT NULL,          -- 'NIFTY', 'BANKNIFTY', 'SENSEX'
    exchange        TEXT NOT NULL,          -- 'NSE' or 'BSE'
    lot_size        INTEGER NOT NULL,
    strike_interval INTEGER NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE simulated_trades (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    instrument_id     UUID NOT NULL REFERENCES instruments(id),
    trade_date        DATE NOT NULL,
    strategy_type     TEXT NOT NULL,        -- 'SHORT_STRADDLE', 'LONG_STRANGLE', ...
    strike_call       NUMERIC NOT NULL,
    strike_put        NUMERIC NOT NULL,
    entry_time        TIMESTAMPTZ NOT NULL,
    entry_call_price  NUMERIC NOT NULL,
    entry_put_price   NUMERIC NOT NULL,
    exit_time         TIMESTAMPTZ,
    exit_call_price   NUMERIC,
    exit_put_price    NUMERIC,
    data_provenance   TEXT NOT NULL,        -- 'LIVE_PAPER' or 'BACKTESTED'
    UNIQUE (instrument_id, trade_date, strategy_type)
);

CREATE TABLE daily_pnl (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trade_id           UUID NOT NULL REFERENCES simulated_trades(id),
    gross_pnl          NUMERIC NOT NULL,
    total_costs        NUMERIC NOT NULL,
    net_pnl            NUMERIC NOT NULL,
    capital_allocated  NUMERIC NOT NULL,
    net_pnl_pct        NUMERIC NOT NULL
);
```

The `data_provenance` field appears on both `option_snapshots` and `simulated_trades` deliberately — the live-vs-backtested distinction (Section 3.2) needs to survive end to end, not just at the summary level.

---

## 7. API Design

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/instruments` | List supported indices and their current config |
| GET | `/api/heatmap/{instrument}/{year}/{month}` | Month heatmap data: day → P&L, color bucket, provenance |
| GET | `/api/heatmap/{instrument}/{year}` | Year-at-a-glance view |
| GET | `/api/trades/{instrument}/{date}` | Full detail for one day: entry/exit prices, cost breakdown, Greeks at entry |
| GET | `/api/equity-curve/{instrument}` | Cumulative P&L time series (date range + provenance filters) |
| GET | `/api/stats/{instrument}` | Win rate, drawdown, Sharpe-like ratio, etc. |
| GET | `/api/arbitrage/signals` | Recent Arbitrage Radar flags |
| GET | `/api/arbitrage/basis/{instrument}` | Futures cash-carry basis time series |
| POST | `/api/auth/signup`, `/api/auth/login` | Standard auth |
| GET | `/api/subscriptions/me` | Current plan status |
| POST | `/api/subscriptions/checkout` | Start a Razorpay checkout session |
| POST | `/api/admin/backtest/run` | (Internal) trigger a backtest run for a date range |
| GET | `/api/admin/data-quality/flags` | (Internal) surface stale-quote/fallback records for review |

---

## 8. Frontend / UX Design

### 8.1 Pages

Public landing (live heatmap teaser + equity curve), Instrument dashboard (select index → today's trade detail + heatmap + equity curve), Day-detail view (entry/exit prices, cost breakdown, Greeks at entry), Arbitrage Radar page, Pricing/subscription page, Account settings, and an internal Admin console.

### 8.2 The heatmap (the centerpiece you originally asked for)

- A GitHub-contribution-style grid, arranged as a real calendar (day-of-week columns) within a month view, with month navigation, plus an optional year-at-a-glance strip for the public marketing page.
- **Color scale:** a diverging scale by % return on allocated capital (not absolute ₹, so days and instruments are comparable) — deep red (large loss) → light red (small loss) → neutral gray (flat) → light green (small profit) → deep green (large profit). Thresholds configurable.
- Non-trading days (holidays/weekends) shown as a distinct empty/neutral cell — never "flat," to avoid reading "no data" as "breakeven."
- Backtested vs. live cells visually distinguished (hatching, icon, or border), with a clear "Live tracking since [date]" divider on the calendar.
- Hover/tap on any day surfaces: index, strategy, strike, entry time & prices, exit time & prices, gross P&L, cost breakdown, net P&L, % return.
- A month-summary strip above the grid: total net P&L, win days vs. loss days, win rate, best day, worst day.

Illustrative sketch of what a few weeks might look like (not real data):

```
Legend:  🟥 big loss   🔴 small loss   ⬜ non-trading day   🟢 small profit   🟩 big profit

Week 1:  ⬜  🟩  🟩  🔴  🟩
Week 2:  🟩  🟩  🟥  🟩  🟢
Week 3:  🟢  🟩  🟩  🟩  🔴
```

That 🟥 in the middle is deliberate — a strategy like this should look exactly like this over time: mostly green, occasionally sharply red. A heatmap with no red at all should make you suspicious of your own pipeline before it makes anyone else trust it.

### 8.3 Equity curve & stats panel

A line chart of cumulative net P&L (or %), ideally with a shaded drawdown underlay, alongside a compact stats table (win rate, average win/loss, max drawdown, Sharpe-like ratio with the tooltip caveat from Section 2.10).

---

## 9. Tech Stack Recommendation

| Layer | Recommendation | Why |
|---|---|---|
| Quant/data backend | Python — FastAPI, NumPy, SciPy, pandas | Best ecosystem for options math and data wrangling; FastAPI gives async performance plus auto-generated API docs |
| Scheduling | APScheduler for MVP → Celery Beat / Airflow later | The two daily jobs (entry, exit) don't need heavy orchestration on day one |
| Database | PostgreSQL + TimescaleDB extension | Relational integrity for trades/users, plus efficient time-series storage for snapshots and P&L history |
| Cache/Queue | Redis | Live-price caching during market hours; job-queue broker as the system grows |
| Frontend | Next.js (React) + TypeScript + Tailwind | Server-side rendering helps the public track-record pages (SEO matters if the growth model is "show the record, attract subscribers") |
| Charting | Recharts/visx for the equity curve; custom SVG/D3 (or a maintained calendar-heatmap library as a starting point) for the heatmap | Off-the-shelf heatmap libraries get you most of the way; expect to extend for the live/backtest styling |
| Auth | A managed provider (e.g. Clerk, Supabase Auth) | Avoid building auth from scratch pre-revenue |
| Payments | Razorpay | India-first, handles UPI/cards/netbanking, the standard choice for an India-only subscription product |
| Hosting | AWS or GCP, Mumbai region | Lower latency to NSE/BSE and to Indian users; aligns with the general direction of Indian data-handling expectations (confirm any specific obligations with counsel — this isn't a blanket legal mandate for every data type) |
| Containerization | Docker Compose for MVP → managed containers (ECS/Cloud Run), Kubernetes only once scale demands it | Avoid premature infrastructure complexity |
| Observability | Sentry for errors + a lightweight metrics/log stack | You need to know immediately if a 9:20 AM entry job silently failed — a missed day breaks the entire "consistent track record" pitch |

---

## 10. Implementation Roadmap

| Phase | Rough duration | Deliverables |
|---|---|---|
| **Phase 0** — groundwork | 1–2 weeks | Legal consult on marketing language; pick data vendor(s); finalize MVP scope (suggest starting with Nifty 50, short straddle only, to prove the pipeline before fanning out) |
| **Phase 1** — MVP | 4–6 weeks | Data ingestion for one index; pricing/cost engine; daily entry/exit job; schema; basic API; heatmap + equity curve UI; start live-forward paper trading **and** a clearly-labeled backtest in parallel |
| **Phase 2** — expand | 4–6 weeks | Add Bank Nifty + Sensex; add strangle variants and configurable width; Arbitrage Radar v1 (parity scanner); risk-metrics panel; auth + free/paid tier gating |
| **Phase 3** — grow | 4–8 weeks | Public marketing site polish (SEO-friendly track-record pages); Razorpay billing; admin/ops console; data-quality alerting; futures cash-carry basis tracker |
| **Phase 4** — real signals or execution | Open-ended, gated on legal sign-off | Only if pursued: RA/IA registration or partnership (for signals) and/or broker-principal algo empanelment (for auto-trade), full audit logging, grievance-redressal workflow, live-money risk controls (kill switches, position limits) well beyond what paper trading needs |

This sequencing assumes a small, focused team and depends heavily on data-vendor lead times — treat it as a starting point, not a commitment.

---

## 11. Team & Skills Needed

- One backend/quant engineer comfortable with Python and willing to learn options math (Black-76, Greeks) if not already familiar
- One frontend engineer (React/Next.js, some data-visualization sense for the heatmap)
- These two roles can be the same person for an MVP, particularly given you've described yourself as software-technical
- Part-time/consulting: a securities lawyer or compliance consultant familiar with SEBI's IA/RA and algo-trading regulations — engage before any paid tier beyond a pure demo goes live
- Later, optionally: a dedicated quant/data person once the Arbitrage Radar and multi-leg strategies get more sophisticated

---

## 12. Cost Estimate (rough, indicative only — confirm current pricing directly)

| Category | Rough range at MVP scale | Notes |
|---|---|---|
| Cloud hosting (Mumbai region) | A few thousand ₹/month | Small Postgres + app instances |
| Market data | Variable, potentially the largest line item | A broker API developer subscription for live data is modest; historical intraday options data from a specialized vendor for backtesting can be a meaningfully larger one-time or recurring cost |
| Auth, error monitoring, misc SaaS | A few thousand ₹/month | Managed auth + Sentry-class tooling |
| Payment gateway | Transaction-based | Razorpay-style percentage fee per transaction — verify current rate |
| Legal/compliance consultation | One-time or retainer | More relevant closer to Phase 3/4, but worth an initial consult in Phase 0 |

---

## 13. Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Data feed drops during the entry/exit window | Fallback sources, alerting, a flag-and-backfill process — never silently fabricate a price |
| A real high-volatility day makes the "consistent green" pitch look bad | This is expected and should be shown, not hidden — an honest stress-test panel ("what would this month have looked like on [a known volatile historical day]") turns intellectual honesty into a selling point |
| Regulatory misstep in marketing language or in a future auto-trade phase | Legal review before any paid, claims-based tier; treat Phase 4 as its own gated project with its own compliance workstream |
| Backtest look-ahead bias inflating the demo track record | Strict point-in-time data discipline (Section 3.3); ideally a second pair of eyes reviews the backtest code |
| Survivorship/cherry-picking bias | Precommit to the instrument/strategy set before seeing results; publish all configured combinations once live |
| Vendor/API lock-in or pricing changes | The adapter pattern (Section 3.1) makes swapping a data source a config change, not a rewrite |
| Key-person dependency | Document assumptions and formulas thoroughly (this plan is a start); consider open-sourcing the non-proprietary pricing/formula layer for outside scrutiny, which also builds credibility |

---

## 14. Appendix A — Core Formulas

**Black-76 (European options on a futures price):**
```
d1 = [ln(F/K) + (σ²/2)·T] / (σ·√T)
d2 = d1 − σ·√T
Call = e^(−r·T) · [F·N(d1) − K·N(d2)]
Put  = e^(−r·T) · [K·N(−d2) − F·N(−d1)]
```

**Put-Call Parity (the basis of the Arbitrage Radar's parity scanner):**
```
C − P = e^(−r·T) · (F − K)
```
A market deviation from this beyond transaction costs implies a conversion/reversal arbitrage exists — buy the cheap side, sell the rich side, hedge with the futures contract.

**Futures fair value (cash-and-carry):**
```
F_fair = S · e^((r − q)·T)
```
where `q` is the estimated continuous dividend yield of the index. If observed futures trade materially above `F_fair` plus costs, a cash-and-carry (buy spot, sell futures) locks in the difference; materially below, a reverse cash-and-carry applies (harder for retail due to short-selling constraints on the cash index).

**Short straddle payoff at expiry:**
```
Payoff to seller = Entry credit − |Spot_expiry − K|
Breakevens = K ± Entry credit
```

---

## 15. Appendix B — Glossary

- **ATM / OTM / ITM:** At-the-money / out-of-the-money / in-the-money, relative to the strike vs. the reference price.
- **Straddle:** A call and a put at the same strike and expiry, bought or sold together.
- **Strangle:** Like a straddle, but with different (typically OTM) strikes for the call and put.
- **Theta:** The rate at which an option's value decays as time passes, all else equal.
- **IV (Implied Volatility):** The volatility level that, plugged into a pricing model, reproduces the option's observed market price.
- **SPAN margin:** NSE's standardized risk-based margining methodology for derivatives positions.
- **STT (Securities Transaction Tax):** A transaction tax levied on securities trades on Indian exchanges.
- **Arbitrage:** A trade that locks in a profit from a pricing discrepancy between related instruments, with close to zero market risk.
- **Cash-and-carry:** An arbitrage strategy exploiting a futures price trading above its fair value relative to spot.
- **Put-Call Parity:** The no-arbitrage pricing relationship linking call price, put price, the underlying, and the strike.
- **Bhavcopy:** NSE/BSE's official end-of-day data file for a trading session.
- **Algo ID:** The unique, exchange-issued identifier that SEBI's 2026 framework requires on every algorithmic order.

---

## 16. Disclaimer

This document is a technical and product architecture planning aid, prepared from publicly available information as of August 2026. It is not legal, tax, investment, or regulatory advice. Regulations, tax rates, expiry conventions, and lot sizes referenced here (SEBI/NSE/BSE circulars, Union Budget 2026 STT rates, and similar) change periodically — verify current versions directly with SEBI, NSE, BSE, or a qualified professional before relying on them for a live product or real capital. The strategies described (straddles and strangles) carry substantial risk, including potentially unlimited loss on short positions, and are directional volatility trades — not risk-free arbitrage — regardless of how they are marketed.