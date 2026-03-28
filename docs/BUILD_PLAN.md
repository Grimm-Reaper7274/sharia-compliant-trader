# Build Plan

This project will be built as a sequence of small, verifiable phases.

## Product assumptions

- The first supported asset class is listed equities.
- The first execution mode is paper trading.
- AI may generate analysis and trade ideas, but a deterministic policy engine must approve all trades.
- Shariah screening rules are explicit, versioned, and explainable.
- The platform must support future compliance workflows, audit logs, and scholar review.

## Phase 0: Foundation

Goal: create a stable base for iterative development.

Deliverables:

- repository scaffold
- backend service skeleton
- project roadmap
- base domain contracts for phases and Shariah rules

Exit criteria:

- backend starts locally
- tests pass
- roadmap and assumptions are documented

Status:

- completed

## Phase 1: Shariah Screening Engine

Goal: determine whether a security is eligible for the platform universe.

Deliverables:

- issuer screening input model
- sector and revenue exclusion rules
- financial ratio screening rules
- screening result object with pass/fail reasons
- ruleset versioning and effective dates

Current progress:

- typed screening input and output contracts implemented
- business activity and financial ratio rules implemented
- live screening API and tests implemented
- persisted screening history and latest-run retrieval implemented
- review-state transitions and run-to-run change tracking implemented
- scheduled review mechanics and due-run filtering implemented
- source provenance and coverage validation implemented
- basic sign-off decisions implemented
- review decision history and traceability implemented
- sector classification and revenue-segment modeling implemented
- purification guidance and estimate calculations implemented
- provider snapshot import pipeline implemented
- due-run rescreen job orchestration and execution APIs implemented
- in-process background scheduler wiring implemented
- generic connector-driven imports implemented
- provider-specific authenticated connectors and scheduler hardening still pending

Exit criteria:

- a stock can be screened with deterministic output
- failures include machine-readable reasons
- ruleset changes can be tracked over time

## Phase 2: Portfolio and Risk Engine

Goal: convert an eligible universe into user-specific target allocations.

Deliverables:

- investor profile model
- risk tolerance and mandate constraints
- position sizing rules
- allocation guardrails
- rebalance proposal generation

Exit criteria:

- given an investor profile and screened universe, the system can propose a constrained portfolio
- all rejected allocations include reasons

## Phase 3: Paper Trading Execution

Goal: simulate live operations without risking capital.

Deliverables:

- broker adapter interface
- paper trading executor
- order lifecycle tracking
- portfolio reconciliation
- kill switch and hard trading limits

Exit criteria:

- paper orders can be submitted, tracked, and reconciled
- all executions are logged with decision provenance

## Phase 4: AI Research and Explanation Layer

Goal: let AI assist without bypassing policy controls.

Deliverables:

- structured AI research prompt and output schema
- explanation generator for screening and portfolio decisions
- signal ingestion with confidence and source tracking
- policy layer separating AI suggestions from executable decisions

Exit criteria:

- AI output is stored as advisory context only
- trade decisions remain reviewable and deterministic

## Phase 5: User, Compliance, and Operations

Goal: make the system usable and governable for real users.

Deliverables:

- onboarding and investor questionnaire
- consent and disclosure records
- audit logs
- admin dashboard
- monitoring and incident workflows

Exit criteria:

- a user can be onboarded and restricted by policy
- critical actions are fully traceable

## Recommended build order

1. Finish Phase 1 before building any serious trading logic.
2. Finish Phase 2 before integrating real broker execution.
3. Keep Phase 3 in paper trading until the policy engine is stable.
4. Add AI only after deterministic decision paths are in place.
