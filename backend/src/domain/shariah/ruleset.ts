export const PROHIBITED_ACTIVITY_CATEGORIES = [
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
    description: "Pork-derived and other non-halal food activity."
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
] as const;

export type ProhibitedActivityCategoryId =
  (typeof PROHIBITED_ACTIVITY_CATEGORIES)[number]["id"];

export interface RulesetArea {
  id: string;
  status: "planned" | "implemented";
  description: string;
}

export interface RulesetMethodology {
  benchmark: string;
  provider: string;
  effectiveDate: string;
  reviewCadence: string;
  sourceUrls: string[];
}

export interface FinancialRatioThresholds {
  debtToAssets: number;
  cashAndInterestBearingToAssets: number;
  receivablesPlusCashToAssets: number;
  nonCompliantIncomeToRevenue: number;
}

export interface ReviewPolicy {
  cadence: "quarterly";
  intervalMonths: number;
}

export interface ShariahRuleset {
  version: string;
  status: "draft" | "active";
  assetClass: string;
  methodology: RulesetMethodology;
  reviewPolicy: ReviewPolicy;
  prohibitedActivityThreshold: number;
  prohibitedActivities: typeof PROHIBITED_ACTIVITY_CATEGORIES;
  financialRatioThresholds: FinancialRatioThresholds;
  notes: string[];
  screeningAreas: RulesetArea[];
}

export const SHARIAH_RULESET: ShariahRuleset = {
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
  prohibitedActivities: PROHIBITED_ACTIVITY_CATEGORIES,
  financialRatioThresholds: {
    debtToAssets: 0.33333,
    cashAndInterestBearingToAssets: 0.33333,
    receivablesPlusCashToAssets: 0.5,
    nonCompliantIncomeToRevenue: 0.05
  },
  notes: [
    "This ruleset is a draft benchmark-aligned implementation for Phase 1.",
    "Scholar review and jurisdiction-specific compliance remain separate future phases.",
    "The current engine covers business activity screening, core financial ratios, purification estimates, and imported issuer profile data."
  ],
  screeningAreas: [
    {
      id: "business-activity",
      status: "implemented",
      description: "Exclude issuers with prohibited primary business activities or revenue exposure."
    },
    {
      id: "financial-ratios",
      status: "implemented",
      description: "Apply financial screening ratios to debt, cash, and receivables."
    },
    {
      id: "purification",
      status: "implemented",
      description: "Estimate purification obligations from non-compliant income and gross distributions."
    },
    {
      id: "issuer-profile-modeling",
      status: "implemented",
      description: "Store sector classifications and revenue segments to support provider snapshot imports."
    }
  ]
};
