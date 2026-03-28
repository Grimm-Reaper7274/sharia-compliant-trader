import type {
  ProjectPhase,
  PurificationEstimateResult,
  RescreenJob,
  ScreeningRunRecord,
  ShariahRuleset
} from "@/types/shariah";

export type ComplianceTone = "halal" | "doubtful" | "non_compliant";

export interface TrendSymbol {
  symbol: string;
  companyName: string;
  sector: string;
  focus: string;
  price: number;
  changePercent: number;
  exchange?: string;
  currency?: string;
  classification?: "investable" | "bank_benchmark";
}

export interface MarketInsight {
  id: string;
  title: string;
  body: string;
  signal: "accumulate" | "review" | "caution";
  metricLabel: string;
  metricValue: string;
}

export interface MacroIndicator {
  id: string;
  label: string;
  value: string;
  context: string;
  source: string;
  tone: "positive" | "neutral" | "warning";
}

export interface SouthAfricanBankLink {
  id: string;
  institution: string;
  description: string;
  accountLabel: string;
  status: "connected" | "available" | "pending" | "sandbox";
  syncMode: "api" | "manual";
  capabilities: string[];
  lastSyncedAt?: string;
}

export interface TradeTicket {
  id: string;
  symbol: string;
  companyName: string;
  side: "buy" | "sell";
  orderType: "market" | "limit";
  quantity: number;
  route: "independent" | "linked_bank";
  venue: string;
  currency: string;
  status: "staged" | "queued" | "simulated_fill";
  createdAt: string;
  limitPrice?: number;
  note?: string;
}

export interface PortfolioHolding {
  id: string;
  symbol: string;
  companyName: string;
  sector: string;
  shares: number;
  avgPrice: number;
  marketPrice: number;
  dayChangePercent: number;
  complianceTone: ComplianceTone;
  purificationRate: number;
  lastScreenedAt: string;
}

export interface WatchlistItem {
  id: string;
  symbol: string;
  companyName: string;
  sector: string;
  thesis: string;
  price: number;
  changePercent: number;
  complianceTone: ComplianceTone;
  lastScreenedAt: string;
  nextReviewDate?: string;
  catalyst?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  tone: "info" | "warning" | "success";
}

export interface UserSettings {
  profile: {
    name: string;
    email: string;
    role: string;
  };
  notifications: {
    screeningComplete: boolean;
    dueReviews: boolean;
    watchlistMoves: boolean;
    scholarNotes: boolean;
  };
  appearance: {
    theme: "midnight" | "graphite";
    density: "comfortable" | "compact";
  };
  locale: {
    region: string;
    exchange: string;
    timezone: string;
    currency: string;
  };
  screening: {
    defaultCurrency: string;
    defaultSourceProvider: string;
    autoSaveWatchlist: boolean;
    showPendingReviews: boolean;
    showBankBenchmarks: boolean;
  };
  execution: {
    preferredRoute: TradeTicket["route"];
    defaultOrderType: TradeTicket["orderType"];
    requireTradeConfirmation: boolean;
  };
}

export interface DashboardOverview {
  ruleset: ShariahRuleset;
  phases: ProjectPhase[];
  runs: ScreeningRunRecord[];
  jobs: RescreenJob[];
  portfolio: PortfolioHolding[];
  watchlist: WatchlistItem[];
  marketInsights: MarketInsight[];
  macroIndicators: MacroIndicator[];
  bankLinks: SouthAfricanBankLink[];
  tradeTickets: TradeTicket[];
  latestEstimate?: PurificationEstimateResult;
}
