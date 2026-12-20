# RenewIQ — Client Onboarding, Health & Renewal Tracker

> **Turning post-sales chaos into operational clarity.** A centralized Customer Success Operations workspace built for B2B SaaS teams managing US-based client portfolios—from initial onboarding through renewal.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0d9488?style=for-the-badge)](https://kusmitha123-kuppala.github.io/RenewIQ-Client-Onboarding-Health-Renewal-Tracker/)
![Stack](https://img.shields.io/badge/Stack-HTML%20%7C%20CSS%20%7C%20Vanilla%20JS%20%7C%20Chart.js-0b1b36?style=for-the-badge)
![Persistence](https://img.shields.io/badge/Storage-LocalStorage%20%2B%20CSV%20Export-1e3a6d?style=for-the-badge)

**Live App:** https://kusmitha123-kuppala.github.io/RenewIQ-Client-Onboarding-Health-Renewal-Tracker/

---

## Why I Built This (Business Problem Solved)

Customer Success teams supporting US-based B2B SaaS accounts often operate across fragmented spreadsheets, ticketing queues, and calendar reminders. That disconnect creates three recurring operational bottlenecks:

1. **Silent Onboarding Delays:** Missed kickoff calls, stalled data imports, or overdue training steps slow down time-to-value without triggering an early alert.
2. **Reactive Renewal Management:** Without a unified health signal combining usage, onboarding, and open escalations, at-risk accounts are discovered too late in the 30-day renewal window.
3. **Manual Coordination & Reporting Overhead:** CSMs lose hours compiling account status updates across Support, Product, and Billing—and rewriting routine follow-ups, QBR briefs, and renewal reminders from scratch.

**RenewIQ** unifies the entire post-sales lifecycle into one structured, operations-ready command center—designed to keep client data clean, workflows predictable, internal handoffs accountable, and client communication proactive.

---

## Key Capabilities & Operational Impact

| CS Operations Pillar | How RenewIQ Solves It |
| --- | --- |
| **1. Portfolio Visibility (Executive Dashboard)** | Tracks **6 real-time KPIs** (Total Accounts, MRR/ARR, 30/60/90-Day Renewals, At-Risk Accounts, Avg Onboarding %, Open Tickets), **3 interactive Chart.js visuals**, and an **Immediate Action Queue** surfacing accounts needing urgent attention. |
| **2. End-to-End Setup (Onboarding Tracker)** | Standardizes every new US client across **6 milestones** (`Contract signed`, `Kickoff call`, `Data import`, `Training`, `Go-live`, `30-day check-in`) with progress bars and automatic red highlighting for overdue steps. |
| **3. Proactive Risk Detection (Client Health)** | Computes a transparent **0–100 Health Score** (`Green 75–100`, `Amber 50–74`, `Red 0–49`) with a plain-English risk driver so ops & CSMs immediately know *why* an account is healthy or at risk. |
| **4. Renewal Forecasting (Kanban Pipeline)** | Visualizes every account across **6 renewal stages** (`90+ days`, `60 days`, `30 days`, `Negotiation`, `Renewed`, `Churned`) with drag-and-drop movement, quick stage selectors, and live per-stage MRR totals. |
| **5. Cross-Functional Coordination (Issue & SLA Tracker)** | Logs client requests routed to **Support, Product, or Billing** with strict priority SLAs (**P1: 4h**, **P2: 24h**, **P3: 72h**), live countdown timers, and red row highlighting on SLA breaches. |
| **6. AI-Assisted Workflows (AI Assistant)** | One-click **"Draft with AI"** synthesizes live account telemetry (health score, overdue milestones, open tickets, renewal date, MRR) into ready-to-copy **Follow-up Emails**, **Executive QBR Summaries**, and **Renewal Reminders** (*can be connected to Claude or Gemini API*). |
| **7. Clean Data & Sheet Portability** | Includes global search, CSM Owner / Plan / Health filters, inline form validation, **one-click CSV export** (ready for Excel / Google Sheets), Dark/Light mode, `localStorage` persistence, and **Reset Demo**. |

---

## Preloaded US SaaS Portfolio

RenewIQ ships with **25 realistic fictional US client accounts** across industries common to North American B2B platforms—including **healthcare, logistics, manufacturing, insurance, retail, energy, and fintech**—plus **10 sample cross-team support tickets** so you can test every workflow immediately.

> *Demo data is fictional.*

---

## How Client Health Score Is Calculated

Instead of an opaque black box, RenewIQ calculates each account's `0–100` score dynamically in `app.js` (`calculateHealth`) from four weighted operational inputs:

| Signal | Max Weight | Scoring Logic |
| --- | --- | --- |
| **Login Activity** | `35 pts` | `<=3d`: 35 · `4–7d`: 28 · `8–14d`: 18 · `15–29d`: 8 · `>=30d`: 0 |
| **Onboarding Progress** | `25 pts` | `round((completed / 6) * 25)`, with a **`-5 pt` penalty** if any incomplete step is overdue |
| **Support & SLA Stability** | `25 pts` | Starts at 25; **`-12`** per open P1, **`-6`** per open P2, **`-2`** per open P3, and **`-5`** if any open ticket breached SLA |
| **Renewal Buffer** | `15 pts` | `Renewed` or `>90d`: 15 · `61–90d`: 12 · `31–60d`: 8 · `<=30d`: 4 · `Churned`: 0 (capped at 15) |

- **Healthy (`75–100` · Green):** Strong adoption, onboarding on track, no critical SLA blockers.
- **Watch (`50–74` · Amber):** Moderate login gaps, open P2/P3 requests, or approaching renewal window.
- **At Risk (`0–49` · Red):** Stalled onboarding, inactive usage, P1/SLA breaches, or imminent renewal risk.

---

## Project Architecture & Workflow

```text
25 US Demo Accounts + CRUD ──▶ localStorage (renewiq_clients_v1 / renewiq_issues_v1)
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
Onboarding Checklists        Issue & SLA Tracker         Renewal Pipeline
(6 milestones + due dates)   (P1 4h / P2 24h / P3 72h)   (6-stage Drag & Drop)
         │                           │                           │
         └───────────────────────────┼───────────────────────────┘
                                     ▼
                    Automated Health Score Engine (0–100)
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
Executive KPI Dashboard      Sortable Health Table       AI Outreach Assistant
(6 KPIs + 3 Chart.js charts) (Color band + Risk reason)  (Email / QBR / Renewal)
```

---

## Screenshots

> _Add captures of your live app under `./docs/` to showcase each tab._

| Executive Dashboard | Onboarding & Health Scorecard |
| --- | --- |
| `![Dashboard](./docs/screenshot-dashboard.png)` | `![Client Health](./docs/screenshot-health.png)` |

| Renewal Pipeline (Kanban) | Issue SLAs & AI Assistant |
| --- | --- |
| `![Renewal Pipeline](./docs/screenshot-pipeline.png)` | `![AI Assistant](./docs/screenshot-ai.png)` |

---

## Run Locally

Zero dependencies or build steps required:

1. **Open directly:** Double-click `index.html` in any modern browser.
2. **Or serve locally:**
   ```bash
   python -m http.server 8080
   # then open http://localhost:8080
   ```

---

## Files in This Repository

- `index.html` — Single-page layout, accessible navigation, Chart.js & Inter font setup, and CRUD modals.
- `style.css` — Responsive navy-and-teal SaaS design system with light/dark theme variables.
- `app.js` — Portfolio state management, 25 US demo accounts, health scoring, onboarding logic, Kanban drag-and-drop, SLA timers, AI draft templates, and CSV export.
- `README.md` — Project overview, business problem solved, health scoring model, and run instructions.
- `.gitignore` — Excludes OS, editor, log, and environment files.
