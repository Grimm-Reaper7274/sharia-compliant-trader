import { createLocalRun } from "@/lib/engine";
import { DEFAULT_PROJECT_PHASES, DEFAULT_RULESET } from "@/lib/ruleset";
import type {
  DashboardOverview,
  MacroIndicator,
  MarketInsight,
  NotificationItem,
  PortfolioHolding,
  SouthAfricanBankLink,
  TradeTicket,
  TrendSymbol,
  UserSettings,
  WatchlistItem
} from "@/types/app";
import type {
  ProjectPhase,
  ScreeningDataSource,
  ScreeningRunRecord,
  SecurityScreeningInput
} from "@/types/shariah";

function buildDataSource(
  provider: string,
  documentName: string,
  asOfDate: string,
  reference: string
): ScreeningDataSource {
  return {
    sourceType: "company_filing",
    provider,
    documentName,
    asOfDate,
    reference,
    covers: ["business_activity", "financials"]
  };
}

function buildInput(
  input: Partial<SecurityScreeningInput> &
    Pick<
      SecurityScreeningInput,
      | "symbol"
      | "companyName"
      | "asOfDate"
      | "primaryBusinessActivity"
      | "financials"
      | "prohibitedBusinessActivities"
    >
): SecurityScreeningInput {
  return {
    dataSources: [
      buildDataSource(
        "Issuer Filings",
        `${input.companyName} Annual Report`,
        input.asOfDate,
        "Segment disclosure and financial notes reviewed."
      )
    ],
    sectorClassifications: [
      {
        scheme: "gics",
        code: "45103010",
        label: "Application Software",
        isPrimary: true
      }
    ],
    revenueSegments: [
      {
        name: "Core operations",
        businessActivity: input.primaryBusinessActivity,
        revenueShare: 0.94
      }
    ],
    ...input
  };
}

const hlalPreviousInput = buildInput({
  symbol: "CLS",
  companyName: "Clicks Group",
  asOfDate: "2025-09-30",
  primaryBusinessActivity: "Retail pharmacy, health, and personal care distribution",
  prohibitedBusinessActivities: [
    {
      category: "conventional_finance",
      revenueShare: 0.008
    }
  ],
  dataSources: [
    buildDataSource(
      "JSE SENS / annual report",
      "Clicks Group annual report",
      "2025-09-30",
      "South African segment disclosure and finance notes reviewed."
    )
  ],
  sectorClassifications: [
    {
      scheme: "jse_sector",
      code: "JSE-RETAIL-PHARMA",
      label: "Retail Pharmacy",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Core South African operations",
      businessActivity: "Retail pharmacy, health, and personal care distribution",
      revenueShare: 0.94
    }
  ],
  financials: {
    totalAssets: 38500,
    totalDebt: 6160,
    cashAndInterestBearingItems: 3080,
    accountsReceivable: 5390,
    totalRevenue: 45800,
    nonCompliantIncome: 550
  }
});

const hlalCurrentInput = buildInput({
  symbol: "CLS",
  companyName: "Clicks Group",
  asOfDate: "2026-03-18",
  primaryBusinessActivity: "Retail pharmacy, health, and personal care distribution",
  prohibitedBusinessActivities: [
    {
      category: "conventional_finance",
      revenueShare: 0.006
    }
  ],
  dataSources: [
    buildDataSource(
      "JSE SENS / annual report",
      "Clicks Group interim update",
      "2026-03-18",
      "Latest JSE filing and note disclosures reviewed."
    )
  ],
  sectorClassifications: [
    {
      scheme: "jse_sector",
      code: "JSE-RETAIL-PHARMA",
      label: "Retail Pharmacy",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Core South African operations",
      businessActivity: "Retail pharmacy, health, and personal care distribution",
      revenueShare: 0.94
    }
  ],
  financials: {
    totalAssets: 40100,
    totalDebt: 5614,
    cashAndInterestBearingItems: 2807,
    accountsReceivable: 5213,
    totalRevenue: 47600,
    nonCompliantIncome: 476
  }
});

const amanInput = buildInput({
  symbol: "MTN",
  companyName: "MTN Group",
  asOfDate: "2026-03-15",
  primaryBusinessActivity: "Telecommunications networks, enterprise connectivity, and fintech rails",
  prohibitedBusinessActivities: [
    {
      category: "conventional_finance",
      revenueShare: 0.014
    }
  ],
  dataSources: [
    buildDataSource(
      "JSE SENS / annual report",
      "MTN Group annual results",
      "2026-03-15",
      "Telecom revenue mix and finance note exposure reviewed."
    )
  ],
  sectorClassifications: [
    {
      scheme: "jse_sector",
      code: "JSE-TELECOM",
      label: "Telecommunications",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Networks and enterprise connectivity",
      businessActivity: "Telecommunications networks, enterprise connectivity, and fintech rails",
      revenueShare: 0.93
    }
  ],
  financials: {
    totalAssets: 236000,
    totalDebt: 73160,
    cashAndInterestBearingItems: 51920,
    accountsReceivable: 44840,
    totalRevenue: 218000,
    nonCompliantIncome: 5232
  }
});

const barqInput = buildInput({
  symbol: "BID",
  companyName: "Bidcorp",
  asOfDate: "2026-01-31",
  primaryBusinessActivity: "Food service distribution with hospitality exposure",
  prohibitedBusinessActivities: [
    {
      category: "entertainment",
      revenueShare: 0.009
    },
    {
      category: "conventional_finance",
      revenueShare: 0.013
    }
  ],
  dataSources: [
    buildDataSource(
      "JSE SENS / annual report",
      "Bidcorp operating update",
      "2026-01-31",
      "Hospitality-linked revenue mix and leverage profile reviewed."
    )
  ],
  sectorClassifications: [
    {
      scheme: "jse_sector",
      code: "JSE-FOODSERVICE",
      label: "Food Service",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Food service distribution",
      businessActivity: "Food service distribution with hospitality exposure",
      revenueShare: 0.93
    }
  ],
  financials: {
    totalAssets: 98000,
    totalDebt: 31360,
    cashAndInterestBearingItems: 12740,
    accountsReceivable: 22540,
    totalRevenue: 214000,
    nonCompliantIncome: 4494
  }
});

const sukrInput = buildInput({
  symbol: "SHP",
  companyName: "Shoprite Holdings",
  asOfDate: "2026-03-08",
  primaryBusinessActivity: "Food retail and wholesale distribution across Southern Africa",
  prohibitedBusinessActivities: [
    {
      category: "conventional_finance",
      revenueShare: 0.011
    }
  ],
  dataSources: [
    buildDataSource(
      "JSE SENS / annual report",
      "Shoprite Holdings interim results",
      "2026-03-08",
      "Retail cashflows, segment notes, and finance exposure reviewed."
    )
  ],
  sectorClassifications: [
    {
      scheme: "jse_sector",
      code: "JSE-CONSUMER-STAPLES",
      label: "Consumer Staples",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Food retail and wholesale",
      businessActivity: "Food retail and wholesale distribution across Southern Africa",
      revenueShare: 0.94
    }
  ],
  financials: {
    totalAssets: 112000,
    totalDebt: 23520,
    cashAndInterestBearingItems: 11200,
    accountsReceivable: 21280,
    totalRevenue: 255000,
    nonCompliantIncome: 3570
  }
});

const ribaInput = buildInput({
  symbol: "SBK",
  companyName: "Standard Bank Group",
  asOfDate: "2026-03-17",
  primaryBusinessActivity:
    "Conventional banking, lending, deposits, treasury, and insurance-linked services",
  prohibitedBusinessActivities: [
    {
      category: "conventional_finance",
      revenueShare: 0.82
    }
  ],
  dataSources: [
    buildDataSource(
      "Standard Bank interim results / SENS",
      "Standard Bank Group interim results",
      "2026-03-17",
      "Conventional banking income remains the dominant commercial activity."
    )
  ],
  sectorClassifications: [
    {
      scheme: "jse_sector",
      code: "JSE-BANKS",
      label: "Banks",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Banking operations",
      businessActivity:
        "Conventional banking, lending, deposits, treasury, and insurance-linked services",
      revenueShare: 0.93
    }
  ],
  financials: {
    totalAssets: 2850000,
    totalDebt: 1938000,
    cashAndInterestBearingItems: 1083000,
    accountsReceivable: 598500,
    totalRevenue: 338000,
    nonCompliantIncome: 57460
  }
});

const hlalPreviousRun = createLocalRun(hlalPreviousInput, [], {
  id: "run-hlal-previous",
  createdAt: "2026-01-06T09:15:00.000Z",
  reviewDecision: {
    status: "approved",
    reviewerRole: "analyst",
    reviewerName: "Amina Patel",
    reviewedAt: "2026-01-07T08:00:00.000Z",
    notes: "Retail and pharmacy mix remained inside the benchmark."
  },
  reviewDecisionHistory: [
    {
      status: "approved",
      reviewerRole: "analyst",
      reviewerName: "Amina Patel",
      reviewedAt: "2026-01-07T08:00:00.000Z",
      notes: "Retail and pharmacy mix remained inside the benchmark."
    }
  ],
  reviewStatus: "superseded"
});

const hlalCurrentRun = createLocalRun(hlalCurrentInput, [hlalPreviousRun], {
  id: "run-hlal-current",
  createdAt: "2026-03-18T11:12:00.000Z",
  reviewDecision: {
    status: "approved",
    reviewerRole: "scholar",
    reviewerName: "Shaykh Ismail Joosub",
    reviewedAt: "2026-03-19T07:35:00.000Z",
    notes: "Debt and impurity ratios improved from the prior review cycle."
  },
  reviewDecisionHistory: [
    {
      status: "approved",
      reviewerRole: "scholar",
      reviewerName: "Shaykh Ismail Joosub",
      reviewedAt: "2026-03-19T07:35:00.000Z",
      notes: "Debt and impurity ratios improved from the prior review cycle."
    }
  ]
});

hlalPreviousRun.supersededByRunId = hlalCurrentRun.id;

const amanRun = createLocalRun(amanInput, [], {
  id: "run-aman-current",
  createdAt: "2026-03-16T10:00:00.000Z",
  reviewDecision: {
    status: "pending"
  }
});

const barqRun = createLocalRun(barqInput, [], {
  id: "run-barq-current",
  createdAt: "2026-01-09T13:10:00.000Z",
  reviewDecision: {
    status: "pending"
  }
});

const sukrRun = createLocalRun(sukrInput, [], {
  id: "run-sukr-current",
  createdAt: "2026-03-09T08:45:00.000Z",
  reviewDecision: {
    status: "approved",
    reviewerRole: "analyst",
    reviewerName: "Yusuf Randera",
    reviewedAt: "2026-03-09T10:15:00.000Z",
    notes: "Food retail mix remains clean with only limited finance-linked income."
  },
  reviewDecisionHistory: [
    {
      status: "approved",
      reviewerRole: "analyst",
      reviewerName: "Yusuf Randera",
      reviewedAt: "2026-03-09T10:15:00.000Z",
      notes: "Food retail mix remains clean with only limited finance-linked income."
    }
  ]
});

const ribaRun = createLocalRun(ribaInput, [], {
  id: "run-riba-current",
  createdAt: "2026-03-17T17:20:00.000Z",
  reviewDecision: {
    status: "rejected",
    reviewerRole: "analyst",
    reviewerName: "Faris Moosa",
    reviewedAt: "2026-03-17T18:10:00.000Z",
    notes: "Primary activity remains conventional banking and treasury intermediation."
  },
  reviewDecisionHistory: [
    {
      status: "rejected",
      reviewerRole: "analyst",
      reviewerName: "Faris Moosa",
      reviewedAt: "2026-03-17T18:10:00.000Z",
      notes: "Primary activity remains conventional banking and treasury intermediation."
    }
  ]
});

export const mockScreeningRuns: ScreeningRunRecord[] = [
  hlalCurrentRun,
  ribaRun,
  amanRun,
  sukrRun,
  barqRun,
  hlalPreviousRun
];

export const trendingSymbols: TrendSymbol[] = [
  {
    symbol: "CLS",
    companyName: "Clicks Group",
    sector: "Retail Pharmacy",
    focus: "Defensive South African consumer franchise with clean screening ratios.",
    price: 365.4,
    changePercent: 0.012,
    exchange: "JSE",
    currency: "ZAR",
    classification: "investable"
  },
  {
    symbol: "MTN",
    companyName: "MTN Group",
    sector: "Telecommunications",
    focus: "JSE telecom heavyweight under active review because governance sign-off is still pending.",
    price: 121.35,
    changePercent: -0.006,
    exchange: "JSE",
    currency: "ZAR",
    classification: "investable"
  },
  {
    symbol: "SHP",
    companyName: "Shoprite Holdings",
    sector: "Consumer Staples",
    focus: "Core food retail exposure with regional scale and resilient rand cash generation.",
    price: 302.75,
    changePercent: 0.009,
    exchange: "JSE",
    currency: "ZAR",
    classification: "investable"
  },
  {
    symbol: "BID",
    companyName: "Bidcorp",
    sector: "Food Service",
    focus: "Watch leverage and hospitality-linked revenue mix before adding new capital.",
    price: 454.82,
    changePercent: 0.015,
    exchange: "JSE",
    currency: "ZAR",
    classification: "investable"
  },
  {
    symbol: "SBK",
    companyName: "Standard Bank Group",
    sector: "Banks",
    focus: "Keep as a South African banking benchmark for comparison, not as a halal investable name.",
    price: 219.9,
    changePercent: 0.004,
    exchange: "JSE",
    currency: "ZAR",
    classification: "bank_benchmark"
  }
];

export const mockPortfolio: PortfolioHolding[] = [
  {
    id: "holding-hlal",
    symbol: "CLS",
    companyName: "Clicks Group",
    sector: "Retail Pharmacy",
    shares: 84,
    avgPrice: 338.2,
    marketPrice: 365.4,
    dayChangePercent: 0.012,
    complianceTone: "halal",
    purificationRate: 0.01,
    lastScreenedAt: hlalCurrentRun.createdAt
  },
  {
    id: "holding-aman",
    symbol: "MTN",
    companyName: "MTN Group",
    sector: "Telecommunications",
    shares: 150,
    avgPrice: 127.8,
    marketPrice: 121.35,
    dayChangePercent: -0.006,
    complianceTone: "doubtful",
    purificationRate: 0.024,
    lastScreenedAt: amanRun.createdAt
  },
  {
    id: "holding-sukr",
    symbol: "SHP",
    companyName: "Shoprite Holdings",
    sector: "Consumer Staples",
    shares: 54,
    avgPrice: 286.1,
    marketPrice: 302.75,
    dayChangePercent: 0.009,
    complianceTone: "halal",
    purificationRate: 0.014,
    lastScreenedAt: sukrRun.createdAt
  }
];

export const mockWatchlist: WatchlistItem[] = [
  {
    id: "watch-hlal",
    symbol: "CLS",
    companyName: "Clicks Group",
    sector: "Retail Pharmacy",
    thesis: "Monitor continued defensive cash generation as the local halal core position grows.",
    price: 365.4,
    changePercent: 0.012,
    complianceTone: "halal",
    lastScreenedAt: hlalCurrentRun.createdAt,
    nextReviewDate: hlalCurrentRun.review.nextReviewDate,
    catalyst: "Trading update"
  },
  {
    id: "watch-barq",
    symbol: "BID",
    companyName: "Bidcorp",
    sector: "Food Service",
    thesis: "Await a fresher review package before expanding exposure.",
    price: 454.82,
    changePercent: 0.015,
    complianceTone: "doubtful",
    lastScreenedAt: barqRun.createdAt,
    nextReviewDate: barqRun.review.nextReviewDate,
    catalyst: "Results presentation"
  },
  {
    id: "watch-riba",
    symbol: "SBK",
    companyName: "Standard Bank Group",
    sector: "Banks",
    thesis: "Track only for exclusion benchmarking and South African bank comparisons.",
    price: 219.9,
    changePercent: 0.004,
    complianceTone: "non_compliant",
    lastScreenedAt: ribaRun.createdAt,
    nextReviewDate: ribaRun.review.nextReviewDate,
    catalyst: "SARB-sensitive rates outlook"
  }
];

export const mockMarketInsights: MarketInsight[] = [
  {
    id: "insight-cadence",
    title: "South African banks remain visible as benchmarks, but not as halal core allocations.",
    body: "The product now separates local bank reference names from the JSE issuers that can move into an investable halal universe.",
    signal: "review",
    metricLabel: "Bank benchmarks",
    metricValue: "01 live run"
  },
  {
    id: "insight-purification",
    title: "Clicks and Shoprite currently anchor the cleanest local defensive screening profile.",
    body: "Both names retain relatively controlled leverage with business activity that is easier to evidence from South African annual reports and SENS releases.",
    signal: "accumulate",
    metricLabel: "Halal core",
    metricValue: "2 names"
  },
  {
    id: "insight-failures",
    title: "MTN remains operationally attractive, but governance confidence is not complete yet.",
    body: "The ratios still fit, but pending review status keeps the name in a disciplined watch state instead of the approved core basket.",
    signal: "caution",
    metricLabel: "Pending review",
    metricValue: "01 issuer"
  }
];

export const mockNotifications: NotificationItem[] = [
  {
    id: "notif-review",
    title: "Bidcorp review package is due",
    description: "Refresh the screen from the next SENS release before scaling this JSE position.",
    createdAt: "2026-03-28T08:10:00.000Z",
    tone: "warning"
  },
  {
    id: "notif-purification",
    title: "Standard Bank funding route synced",
    description: "Your linked cash rail is available for self-directed execution.",
    createdAt: "2026-03-28T06:45:00.000Z",
    tone: "success"
  },
  {
    id: "notif-connector",
    title: "CLS trade ticket queued",
    description: "Your independent JSE limit order is staged and ready for confirmation.",
    createdAt: "2026-03-27T13:20:00.000Z",
    tone: "info"
  }
];

export const macroIndicators: MacroIndicator[] = [
  {
    id: "macro-repo",
    label: "SARB repo rate",
    value: "6.75%",
    context: "Still the anchor variable for local bank spreads, discount rates, and consumer stress.",
    source: "SARB",
    tone: "warning"
  },
  {
    id: "macro-cpi",
    label: "Headline CPI",
    value: "3.0%",
    context: "Disinflation is supportive for consumer defensives and cleaner equity cash flows.",
    source: "Stats SA",
    tone: "positive"
  },
  {
    id: "macro-gdp",
    label: "GDP growth pulse",
    value: "1.1%",
    context: "Growth remains modest, so balance-sheet discipline still matters more than pure topline optimism.",
    source: "Stats SA",
    tone: "neutral"
  },
  {
    id: "macro-zar",
    label: "USD/ZAR pulse",
    value: "18.42",
    context: "A softer rand supports offshore earners while raising import pressure for local consumers.",
    source: "Market snapshot",
    tone: "neutral"
  }
];

export const defaultBankLinks: SouthAfricanBankLink[] = [
  {
    id: "bank-fnb",
    institution: "FNB",
    description: "Linked for balance snapshots and beneficiary verification.",
    accountLabel: "FNB Premier",
    status: "connected",
    syncMode: "api",
    capabilities: ["Balance sync", "Beneficiary payout", "Trade settlement"],
    lastSyncedAt: "2026-03-28T07:05:00.000Z"
  },
  {
    id: "bank-standard",
    institution: "Standard Bank",
    description: "Connected as a cash funding rail for self-directed execution.",
    accountLabel: "Standard Bank AutoShare",
    status: "connected",
    syncMode: "api",
    capabilities: ["Cash sweep", "Transfer funding", "Trade settlement"],
    lastSyncedAt: "2026-03-28T06:40:00.000Z"
  },
  {
    id: "bank-absa",
    institution: "Absa",
    description: "Available for manual linking if you want a second settlement route.",
    accountLabel: "Absa Trading Wallet",
    status: "available",
    syncMode: "manual",
    capabilities: ["Manual transfer", "Trade settlement"]
  },
  {
    id: "bank-nedbank",
    institution: "Nedbank",
    description: "Pending verification for account confirmation and funding sync.",
    accountLabel: "Nedbank Greenbacks",
    status: "pending",
    syncMode: "api",
    capabilities: ["Funding sync", "Manual settlement"]
  },
  {
    id: "bank-capitec",
    institution: "Capitec",
    description: "Sandbox link for retail cash funding and settlement testing.",
    accountLabel: "Capitec Savings",
    status: "sandbox",
    syncMode: "manual",
    capabilities: ["Funding simulation", "Transfer testing"]
  },
  {
    id: "bank-investec",
    institution: "Investec",
    description: "Private banking route for larger-ticket execution workflows.",
    accountLabel: "Investec Private Client",
    status: "available",
    syncMode: "api",
    capabilities: ["Cash sweep", "Settlement", "Reporting export"]
  }
];

export const defaultTradeTickets: TradeTicket[] = [
  {
    id: "trade-cls-buy",
    symbol: "CLS",
    companyName: "Clicks Group",
    side: "buy",
    orderType: "limit",
    quantity: 20,
    route: "independent",
    venue: "JSE",
    currency: "ZAR",
    status: "queued",
    createdAt: "2026-03-27T13:15:00.000Z",
    limitPrice: 360,
    note: "Staggered accumulation into a halal consumer core."
  },
  {
    id: "trade-shp-buy",
    symbol: "SHP",
    companyName: "Shoprite Holdings",
    side: "buy",
    orderType: "market",
    quantity: 12,
    route: "linked_bank",
    venue: "JSE",
    currency: "ZAR",
    status: "simulated_fill",
    createdAt: "2026-03-26T09:40:00.000Z",
    note: "Funded through linked Standard Bank cash route."
  },
  {
    id: "trade-mtn-sell",
    symbol: "MTN",
    companyName: "MTN Group",
    side: "sell",
    orderType: "limit",
    quantity: 40,
    route: "independent",
    venue: "JSE",
    currency: "ZAR",
    status: "staged",
    createdAt: "2026-03-28T05:55:00.000Z",
    limitPrice: 124,
    note: "Reduce until governance review is completed."
  }
];

export const defaultSettings: UserSettings = {
  profile: {
    name: "Muhammad Ibrahim",
    email: "muhammad@example.com",
    role: "South Africa portfolio lead"
  },
  notifications: {
    screeningComplete: true,
    dueReviews: true,
    watchlistMoves: true,
    scholarNotes: true
  },
  appearance: {
    theme: "midnight",
    density: "comfortable"
  },
  locale: {
    region: "South Africa",
    exchange: "JSE",
    timezone: "Africa/Johannesburg",
    currency: "ZAR"
  },
  screening: {
    defaultCurrency: "ZAR",
    defaultSourceProvider: "JSE SENS / annual report",
    autoSaveWatchlist: true,
    showPendingReviews: true,
    showBankBenchmarks: true
  },
  execution: {
    preferredRoute: "independent",
    defaultOrderType: "limit",
    requireTradeConfirmation: true
  }
};

export const mockLandingPhases: ProjectPhase[] = DEFAULT_PROJECT_PHASES;
export const mockRuleset = DEFAULT_RULESET;

export const defaultDashboard: DashboardOverview = {
  ruleset: mockRuleset,
  phases: mockLandingPhases,
  runs: mockScreeningRuns,
  jobs: [
    {
      id: "job-barq-1",
      symbol: "BID",
      status: "awaiting_input",
      createdAt: "2026-03-28T05:50:00.000Z",
      sourceRunId: barqRun.id,
      sourceRunAsOfDate: barqRun.input.asOfDate
    }
  ],
  portfolio: mockPortfolio,
  watchlist: mockWatchlist,
  marketInsights: mockMarketInsights,
  macroIndicators,
  bankLinks: defaultBankLinks,
  tradeTickets: defaultTradeTickets
};
