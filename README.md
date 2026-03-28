# Shariah-Compliant Trader

This repository is being built in phases to support a Shariah-compliant, AI-assisted trading platform.

## Build principles

- Start with paper-trading-safe foundations before live execution.
- Keep Shariah screening deterministic and versioned.
- Treat AI as a research and explanation layer, not an unchecked order sender.
- Design for auditability, compliance, and user-specific constraints from the start.

## Current scope

Phase 0 is in place:

- a documented delivery roadmap
- a minimal TypeScript backend service
- initial domain models for project phases and the Shariah ruleset contract

Phase 1 is now in progress:

- typed Shariah screening input/output models
- benchmark-aligned business activity and financial ratio rules
- deterministic screening results with machine-readable failed checks
- a live `POST /api/shariah/screen` endpoint
- persisted screening history with retrieval endpoints
- due-run rescreen job orchestration with queue and execute APIs
- a full React + Vite + TypeScript frontend workspace in `frontend/`

## Commands

From the repository root:

```bash
npm run dev:backend
npm run dev:frontend
npm run build:frontend
npm run test:backend
```

## Frontend

The frontend lives in `frontend/` and is built with:

- React
- Vite
- TypeScript
- Tailwind CSS

It connects to the backend at `http://127.0.0.1:3000` by default.

### Run locally

1. Install dependencies from the repository root:

```bash
npm install
```

2. Start the backend on `127.0.0.1:3000`:

```bash
npm run dev:backend
```

3. In a second terminal, start the frontend:

```bash
npm run dev:frontend
```

4. Open the Vite URL shown in the terminal, typically:

```text
http://127.0.0.1:5173
```

### Frontend notes

- The default route `/` opens the landing page.
- The app shell pages live under `/dashboard`, `/screening`, `/portfolio`, `/purification`, `/watchlist`, and `/settings`.
- If the backend is unavailable for a supported workflow, the frontend falls back to a typed local mock/data layer so the UI remains navigable.
- You can override the backend base URL with `VITE_API_BASE_URL` if needed.

The backend exposes:

- `GET /health`
- `GET /api/project/phases`
- `GET /api/shariah/ruleset`
- `POST /api/shariah/screen`
- `GET /api/shariah/ingestion/connectors`
- `POST /api/shariah/ingestion/connectors/import`
- `GET /api/shariah/ingestion/issuer-snapshots`
- `POST /api/shariah/ingestion/issuer-snapshots`
- `GET /api/shariah/screenings`
- `GET /api/shariah/screenings/latest`
- `POST /api/shariah/screenings/:runId/purification-estimate`
- `POST /api/shariah/screenings/:runId/review`
- `GET /api/shariah/rescreen-jobs`
- `GET /api/shariah/rescreen-jobs/scheduler`
- `POST /api/shariah/rescreen-jobs/queue-due`
- `POST /api/shariah/rescreen-jobs/:jobId/execute`

The backend currently runs TypeScript directly with Node's native type-stripping support, so no external runtime dependencies are required yet.
Screening history is stored locally by default in `backend/data/screening-runs.json`.
Rescreen jobs are stored locally by default in `backend/data/rescreen-jobs.json`.
`GET /api/shariah/screenings` supports `symbol`, `limit`, `status=current|superseded`, and `reviewState=scheduled|due`.
`GET /api/shariah/ingestion/connectors` returns the currently enabled issuer snapshot connectors.
`POST /api/shariah/ingestion/connectors/import` fetches a normalized issuer snapshot through a connector, currently with an HTTPS-only URL connector that blocks local and private-network hosts.
`POST /api/shariah/ingestion/issuer-snapshots` imports a provider-style issuer snapshot, derives prohibited revenue exposure from revenue segments, and creates a screening run.
`GET /api/shariah/ingestion/issuer-snapshots` supports `symbol`, `provider`, and `limit`.
Review decisions can be recorded with `POST /api/shariah/screenings/:runId/review`.
`POST /api/shariah/screenings/:runId/purification-estimate` converts a stored screening run plus dividend inputs into a concrete purification estimate.
`GET /api/shariah/rescreen-jobs` supports `symbol`, `limit`, and `status=awaiting_input|completed`.
`GET /api/shariah/rescreen-jobs/scheduler` returns the scheduler state and last run result.
`POST /api/shariah/rescreen-jobs/queue-due` scans current due runs and opens one job per source run.
`POST /api/shariah/rescreen-jobs/:jobId/execute` requires a fresh screening payload for the same symbol, with a later `asOfDate` than the due source run.
The backend process also runs an in-process background scheduler by default. It can be controlled with `RESCREEN_SCHEDULER_ENABLED`, `RESCREEN_SCHEDULER_INTERVAL_MS`, and `RESCREEN_SCHEDULER_RUN_ON_START`.

## Screening payload

`POST /api/shariah/screen` expects revenue shares as decimal ratios, where `0.05` means `5%`.
The request must also include `dataSources` that together cover both `business_activity` and `financials`.

Example:

```json
{
  "symbol": "HLAL",
  "companyName": "Halal Systems Inc.",
  "asOfDate": "2026-03-17",
  "primaryBusinessActivity": "Enterprise software",
  "dataSources": [
    {
      "sourceType": "company_filing",
      "provider": "Issuer Filings",
      "documentName": "2025 Annual Report",
      "asOfDate": "2025-12-31",
      "reference": "Annual report segment and financial note review",
      "referenceUrl": "https://example.com/filings/hlal-2025-annual-report",
      "covers": ["business_activity", "financials"]
    }
  ],
  "prohibitedBusinessActivities": [
    {
      "category": "conventional_finance",
      "revenueShare": 0.01
    }
  ],
  "financials": {
    "totalAssets": 1000,
    "totalDebt": 200,
    "cashAndInterestBearingItems": 150,
    "accountsReceivable": 100,
    "totalRevenue": 500,
    "nonCompliantIncome": 10
  }
}
```

The current Phase 1 implementation covers:

- prohibited business activity revenue exposure
- debt to assets ratio
- cash and interest-bearing items to assets ratio
- receivables plus cash to assets ratio
- non-compliant income to revenue ratio
- persisted screening runs with historical lookup by symbol and latest-run retrieval
- per-symbol run lifecycle with `current` and `superseded` state
- change tracking against the previous screening run
- quarterly review scheduling and due-for-rescreen filtering
- source provenance with coverage validation and provider summaries
- sector classification and revenue-segment modeling on screening inputs
- provider snapshot import flow that derives screening inputs from external issuer payloads
- connector-driven issuer snapshot import scaffolding
- explicit analyst or scholar review decisions on stored runs
- append-only review decision history on each screening run
- purification guidance on each screening result
- purification estimate calculations from stored runs and gross distributions
- rescreen job queueing for due current runs
- controlled rescreen execution that supersedes the old current run only after fresh input is supplied
- in-process background scheduling for automatic due-run queue scans

See [docs/PHASE_1_SCREENING.md](/C:/Users/muham/OneDrive/Desktop/shariah%20complient%20trader/docs/PHASE_1_SCREENING.md) for the current scope and known gaps.

## Next step

The next Phase 1 slice is still inside the screening engine:

- add richer input coverage for sector classifications and data provenance
- harden the scheduler beyond a single-process in-memory runtime
- add provider-specific authenticated connectors instead of only generic normalized imports

See [docs/BUILD_PLAN.md](/C:/Users/muham/OneDrive/Desktop/shariah%20complient%20trader/docs/BUILD_PLAN.md) for the phased roadmap.
