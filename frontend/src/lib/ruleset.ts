import type {
  ProjectPhase,
  ProhibitedActivityCategory,
  ShariahRuleset
} from "@/types/shariah";

export const DEFAULT_PROHIBITED_ACTIVITIES: ProhibitedActivityCategory[] = [
  {
    id: "conventional_finance",
    label: "Conventional finance",
    description: "Non-Islamic banking, lending, finance, and insurance activity."
  },
  {
    id: "alcohol_and_intoxicants",
    label: "Alcohol and intoxicants",
    description: "Alcohol-related products and intoxicant production or trade."
  },
  {
    id: "pork_and_non_halal_food",
    label: "Pork and non-halal food",
    description: "Pork-derived and non-halal food activity."
  },
  {
    id: "entertainment",
    label: "Entertainment",
    description: "Non-compliant entertainment activities identified by the ruleset."
  },
  {
    id: "tobacco",
    label: "Tobacco",
    description: "Tobacco production, trade, or related revenue."
  },
  {
    id: "weapons_and_defence",
    label: "Weapons and defence",
    description: "Weapons, arms, or defence-related activity."
  }
];

export const DEFAULT_RULESET: ShariahRuleset = {
  version: "0.3.0",
  status: "draft",
  assetClass: "listed_equities",
  methodology: {
    benchmark: "FTSE Yasaar Global Equity Shariah Index Series",
    provider: "LSEG FTSE Russell / Yasaar Limited",
    effectiveDate: "2025-04",
    reviewCadence: "Quarterly benchmark review",
    sourceUrls: [
      "https://www.lseg.com/en/ftse-russell/indices/global-shariah",
      "https://www.lseg.com/content/dam/ftse-russell/en_us/documents/ground-rules/ftse-yasaar-global-equity-shariah-index-series-ground-rules.pdf"
    ]
  },
  reviewPolicy: {
    cadence: "quarterly",
    intervalMonths: 3
  },
  prohibitedActivityThreshold: 0.05,
  prohibitedActivities: DEFAULT_PROHIBITED_ACTIVITIES,
  financialRatioThresholds: {
    debtToAssets: 0.33333,
    cashAndInterestBearingToAssets: 0.33333,
    receivablesPlusCashToAssets: 0.5,
    nonCompliantIncomeToRevenue: 0.05
  },
  notes: [
    "This benchmark-aligned ruleset is the current draft implementation for listed equities.",
    "Final approval remains a governed process that includes scholar review and jurisdiction-specific policy.",
    "The current engine covers business activity exposure, financial ratios, provenance, and purification guidance."
  ],
  screeningAreas: [
    {
      id: "business-activity",
      status: "implemented",
      description: "Exclude issuers with prohibited core activity or excessive non-compliant revenue."
    },
    {
      id: "financial-ratios",
      status: "implemented",
      description: "Apply debt, liquidity, and impure income ratio screens."
    },
    {
      id: "purification",
      status: "implemented",
      description: "Estimate purification exposure against gross distributions."
    },
    {
      id: "issuer-profile-modeling",
      status: "implemented",
      description: "Capture sector and segment evidence to support auditable screening decisions."
    }
  ]
};

export const DEFAULT_PROJECT_PHASES: ProjectPhase[] = [
  {
    id: "phase-0-foundation",
    name: "Foundation",
    status: "completed",
    summary: "Repository scaffold, roadmap, and typed backend foundations."
  },
  {
    id: "phase-1-screening",
    name: "Shariah Screening Engine",
    status: "in_progress",
    summary: "Deterministic screening, provenance, review workflows, and purification estimates."
  },
  {
    id: "phase-2-portfolio",
    name: "Portfolio and Risk Engine",
    status: "pending",
    summary: "Investor constraints, portfolio oversight, and compliance-aware analytics."
  },
  {
    id: "phase-3-paper-trading",
    name: "Paper Trading Execution",
    status: "pending",
    summary: "Broker abstractions, simulated execution, and reconciliation."
  },
  {
    id: "phase-4-ai-layer",
    name: "AI Research and Explanation",
    status: "pending",
    summary: "Structured AI reasoning behind deterministic policy controls."
  },
  {
    id: "phase-5-operations",
    name: "User, Compliance, and Operations",
    status: "pending",
    summary: "Onboarding, auditability, monitoring, and admin tooling."
  }
];
