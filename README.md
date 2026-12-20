# RenewIQ — Client Onboarding, Health & Renewal Tracker

**Live Demo:** https://kusmitha123-kuppala.github.io/RenewIQ-Client-Onboarding-Health-Renewal-Tracker/

A polished, zero-build, single-page web application designed for B2B SaaS Customer Success teams managing US-based client portfolios. Built with plain HTML, CSS, vanilla JavaScript, and Chart.js, with full `localStorage` persistence for effortless hosting on GitHub Pages.

> **Note:** Demo data is fictional.

---

## Business Problem Solved

B2B SaaS Customer Success teams often juggle onboarding milestones in spreadsheets, support escalations in ticketing tools, renewal forecasts in CRM pipelines, and account health in disconnected notes. That fragmentation causes silent churn risks—missed onboarding handoffs, breached SLAs, and late renewal outreach—to slip through the cracks until it is too late.

**RenewIQ** consolidates the entire post-sales lifecycle into a single operational command center:
- **Early Risk Detection:** Automatically scores account health from live adoption, onboarding, support SLA, and renewal proximity signals with clear human-readable reasons.
- **Zero-Leakage Onboarding:** Flags overdue client milestones before they delay time-to-value.
- **Proactive Renewal Management:** Gives CSMs and CS leaders instant visibility into 30/60/90-day renewal exposure and drag-and-drop stage progression.
- **Faster Client Outreach:** Synthesizes live account telemetry into ready-to-send follow-up emails, QBR briefs, and renewal reminders in one click.

---

## Features

- **Executive Dashboard:**
  - 6 live KPI cards: Total Accounts, Monthly Recurring Revenue (MRR), Renewals Due (30/60/90 days), At-Risk Accounts, Avg Onboarding Completion, and Open Tickets.
  - 3 interactive Chart.js visualizations: Health Score Distribution (doughnut), Renewals by Month (bar), and Open Tickets by Priority (bar).
  - Immediate Action Queue highlighting urgent accounts.
- **Onboarding Tracker:**
  - Per-client 6-step milestone checklist (`Contract signed`, `Kickoff call`, `Data import`, `Training`, `Go-live`, `30-day check-in`).
  - Interactive completion checkboxes, dynamic progress bars, and automatic red overdue-step highlighting.
- **Client Health Scorecard:**
  - Composite `0–100` health score color-coded **Green (75–100)**, **Amber (50–74)**, and **Red (0–49)** with the exact driver/reason displayed.
  - Sortable columns and global search/filter support.
- **Renewal Pipeline (Kanban):**
  - 6 stages (`90+ days`, `60 days`, `30 days`, `Negotiation`, `Renewed`, `Churned`) with native HTML5 drag-and-drop and a quick stage selector for mobile/keyboard accessibility.
- **Issue & SLA Tracker:**
  - Log client escalations by priority (`P1` 4h SLA, `P2` 24h SLA, `P3` 72h SLA), owner, internal team (`Support`, `Product`, `Billing`), and status.
  - Live SLA countdown timers with automatic red row highlighting for overdue SLAs.
- **AI Assistant ("Draft with AI"):**
  - Generates personalized Follow-up Emails, Executive QBR Summaries, and Renewal Reminders from live account metrics using deterministic smart templates (no API key required).
  - *Can be connected to Claude or Gemini API.*
- **Portfolio Controls & Persistence:**
  - Preloaded with **25 realistic fictional US client accounts** and **10 sample support issues**.
  - Add, edit, and delete clients and tickets with inline form validation.
  - Global search, CSM Owner / Plan / Health filters, CSV export, Dark/Light mode toggle, empty states, and a **Reset Demo** button.

---

## Screenshots

> _Placeholder: Add screenshots of your live deployment below._

| Dashboard (Light Mode) | Renewal Pipeline & Health Scorecard |
| --- | --- |
| `![Dashboard Screenshot](./docs/screenshot-dashboard.png)` | `![Pipeline Screenshot](./docs/screenshot-pipeline.png)` |

| Onboarding Tracker & Issue SLAs | AI Assistant & Dark Mode |
| --- | --- |
| `![Onboarding Screenshot](./docs/screenshot-onboarding.png)` | `![AI Assistant Screenshot](./docs/screenshot-ai.png)` |

---

## How Clients' Health Score Is Calculated

Every client receives a composite score from **0 to 100** computed in real time from four weighted operational signals in `app.js` (`calculateHealth`):

1. **Login Activity (0–35 pts):**
   - `<= 3 days` since last login: **35 pts**
   - `4–7 days`: **28 pts**
   - `8–14 days`: **18 pts**
   - `15–29 days`: **8 pts**
   - `>= 30 days`: **0 pts**
2. **Onboarding Progress (0–25 pts):**
   - Proportional to completed checklist steps: `round((completed / 6) * 25)`
   - **-5 pt penalty** (floored at 0) if any incomplete onboarding step is past its due date.
3. **Open Ticket Stability (0–25 pts):**
   - Starts at **25 pts**
   - **-12 pts** per open `P1` ticket, **-6 pts** per open `P2` ticket, **-2 pts** per open `P3` ticket
   - **-5 pt penalty** if any open ticket has breached its SLA (floored at 0).
4. **Renewal Buffer (0–15 pts):**
   - `Renewed` stage or `> 90 days` to renewal: **15 pts**
   - `61–90 days`: **12 pts**
   - `31–60 days`: **8 pts**
   - `<= 30 days`: **4 pts**
   - `Churned` stage: **0 pts** (overall score capped at 15)

**Color Bands:**
- **Green — Healthy (`75–100`)**
- **Amber — Watch (`50–74`)**
- **Red — At Risk (`0–49`)**

---

## How to Run Locally

No build tools, package managers, or backend server are required.

### Option 1: Open Directly
Double-click `index.html` or open it in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run a Local Static Server (Recommended)
```bash
# Using Python 3
python -m http.server 8080

# Or using Node.js
npx serve .
```
Then visit `http://localhost:8080`.

---

## Tech Stack

- **HTML5** (semantic markup & ARIA accessibility attributes)
- **CSS3** (custom properties, CSS Grid/Flexbox, responsive breakpoints, dark/light themes, Inter font)
- **Vanilla JavaScript (ES6+)** (`localStorage` persistence, drag-and-drop Kanban, CSV export, SLA timers)
- **Chart.js v4** (via jsDelivr CDN)
