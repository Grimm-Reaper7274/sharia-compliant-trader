# Phase 1 Screening

This document describes the current Phase 1 screening slice.

## What is implemented

- a deterministic `POST /api/shariah/screen` API
- persisted screening run storage
- `GET /api/shariah/screenings` history retrieval
- `GET /api/shariah/screenings/latest` latest-run retrieval
- typed request validation
- source provenance validation
- sector classification modeling
- revenue-segment modeling
- prohibited business activity screening
- core financial ratio screening
- machine-readable pass/fail checks
- per-symbol run supersession state
- comparison to the previous screening run
- quarterly review date calculation
- due-for-review filtering for the current universe
- explicit sign-off decisions recorded on runs
- purification guidance on screening results
- purification estimate API for stored runs
- provider snapshot import API that derives screening inputs from issuer payloads
- connector-driven issuer snapshot import scaffolding
- rescreen job queueing for current due runs
- rescreen job execution with fresh screening payloads
- an in-process scheduler trigger for automatic due-run scans
- append-only review decision history for governance traceability

## Current input model

The API expects:

- issuer identity fields
- a descriptive primary business activity string
- source provenance records covering both business activity and financial inputs
- prohibited business activity exposures as revenue-share ratios
- financial statements needed for ratio checks

Revenue-share values are decimal ratios:

- `0.05` means `5%`
- `0.33333` means `33.333%`

## Current rule coverage

The draft ruleset is benchmark-aligned to the FTSE Yasaar Global Equity Shariah approach used as a Phase 1 reference.

Business activity threshold:

- prohibited activity revenue share must not exceed `5%`

Financial ratio thresholds:

- debt to assets must be below `33.333%`
- cash and interest-bearing items to assets must be below `33.333%`
- receivables plus cash to assets must be below `50%`
- non-compliant income to revenue must not exceed `5%`

## Current output

The screening result includes:

- overall compliance decision
- calculated ratios
- every individual check
- failed checks as a separate list for downstream policy logic

Each persisted screening run includes:

- a generated run ID
- a creation timestamp
- the original validated input
- the screening result
- source provider and coverage summary in the screening result
- a run state of `current` or `superseded`
- a link to the superseding run when applicable
- a diff showing compliance changes and newly failed or resolved checks
- a review schedule with next review date and due/scheduled state
- a review decision of `pending`, `approved`, or `rejected`
- an append-only review decision history
- reviewer role, reviewer identity, timestamp, and notes when signed off
- optional sector classifications and revenue segments when richer issuer data is available

Each persisted rescreen job includes:

- a generated job ID
- source run linkage and source review date
- a status of `awaiting_input` or `completed`
- completion metadata linking the job to the new run after execution

Purification handling now includes:

- an issuer-level purification rate derived from non-compliant income to revenue
- explicit guidance on whether purification is required
- a stored-run estimate workflow based on share count and gross distributions

Imported issuer snapshot handling now includes:

- provider and provider snapshot identifiers
- sector classifications and revenue segments
- derived prohibited revenue exposure from the segment model
- a linked screening run created from the normalized import

The scheduler layer includes:

- automatic queue scans on backend startup by default
- configurable interval-based scans inside the backend process
- overlap protection so a second scan is skipped while one is already running
- a scheduler status payload with last run metadata

The connector layer now includes:

- connector discovery for supported ingestion methods
- a generic normalized JSON HTTPS connector
- URL validation that blocks local and private-network targets
- fetched-payload validation before import into the screening run store

## Deliberate gaps in this slice

This is not yet a production-grade Shariah compliance system. The following are intentionally deferred:

- provider-specific authenticated market-data and fundamentals connectors
- scheduler hardening beyond a single backend process

## Why this slice comes first

The product cannot safely automate portfolio selection or trading until the investable universe is screened by a deterministic policy engine. This phase creates that foundation.
