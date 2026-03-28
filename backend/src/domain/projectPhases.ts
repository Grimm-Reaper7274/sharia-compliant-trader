export type ProjectPhaseStatus = "in_progress" | "pending" | "completed";

export interface ProjectPhase {
  id: string;
  name: string;
  status: ProjectPhaseStatus;
  summary: string;
}

export const PROJECT_PHASES: ReadonlyArray<ProjectPhase> = [
  {
    id: "phase-0-foundation",
    name: "Foundation",
    status: "completed",
    summary: "Repository scaffold, TypeScript backend service, and roadmap."
  },
  {
    id: "phase-1-screening",
    name: "Shariah Screening Engine",
    status: "in_progress",
    summary: "Deterministic issuer eligibility checks with explicit reasons and ratios."
  },
  {
    id: "phase-2-portfolio",
    name: "Portfolio and Risk Engine",
    status: "pending",
    summary: "Investor constraints, position sizing, and rebalance proposals."
  },
  {
    id: "phase-3-paper-trading",
    name: "Paper Trading Execution",
    status: "pending",
    summary: "Broker adapter, simulated execution, and reconciliation."
  },
  {
    id: "phase-4-ai-layer",
    name: "AI Research and Explanation",
    status: "pending",
    summary: "Structured AI analysis kept behind deterministic policy controls."
  },
  {
    id: "phase-5-operations",
    name: "User, Compliance, and Operations",
    status: "pending",
    summary: "Onboarding, auditability, monitoring, and admin tooling."
  }
];
