import { createLocalRun, estimatePurificationLocally, screenSecurityLocally } from "@/lib/engine";
import { DEFAULT_PROJECT_PHASES, DEFAULT_RULESET } from "@/lib/ruleset";
import {
  defaultDashboard,
  mockMarketInsights,
  mockNotifications,
  mockScreeningRuns,
  trendingSymbols
} from "@/mock/mockData";
import { marketAccessApi } from "@/services/marketAccessApi";
import { loadBankLinks, loadTradeTickets } from "@/services/marketAccessService";
import { loadPortfolio } from "@/services/portfolioService";
import { loadSettings } from "@/services/settingsService";
import {
  cacheRun,
  getCachedRunById,
  getCachedRuns,
  mergeScreeningRuns
} from "@/services/screeningCache";
import { shariahApi } from "@/services/shariahApi";
import { loadWatchlist } from "@/services/watchlistService";
import type { DashboardOverview, NotificationItem, TrendSymbol } from "@/types/app";
import type {
  ProjectPhase,
  PurificationEstimateInput,
  ScreeningRunRecord,
  SecurityScreeningInput,
  ShariahRuleset
} from "@/types/shariah";

function mergeRuns(remoteRuns: ScreeningRunRecord[]) {
  return mergeScreeningRuns(remoteRuns, getCachedRuns(), mockScreeningRuns);
}

async function safeRemote<T>(loader: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await loader();
  } catch {
    return fallback;
  }
}

export async function loadLandingData() {
  const [ruleset, phases] = await Promise.all([
    safeRemote(() => shariahApi.getRuleset(), DEFAULT_RULESET),
    safeRemote(() => shariahApi.getProjectPhases(), DEFAULT_PROJECT_PHASES)
  ]);

  return {
    ruleset,
    phases,
    macroIndicators: defaultDashboard.macroIndicators,
    bankLinks: loadBankLinks()
  };
}

export async function loadDashboardData(): Promise<DashboardOverview> {
  const [ruleset, phases, remoteRuns, jobs] = await Promise.all([
    safeRemote(() => shariahApi.getRuleset(), defaultDashboard.ruleset),
    safeRemote(() => shariahApi.getProjectPhases(), defaultDashboard.phases),
    safeRemote(() => shariahApi.listScreenings({ limit: 12 }), []),
    safeRemote(() => shariahApi.getRescreenJobs({ limit: 6 }), defaultDashboard.jobs)
  ]);

  return {
    ruleset,
    phases,
    runs: mergeRuns(remoteRuns),
    jobs,
    portfolio: loadPortfolio(),
    watchlist: loadWatchlist(),
    marketInsights: mockMarketInsights,
    macroIndicators: defaultDashboard.macroIndicators,
    bankLinks: await safeRemote(() => marketAccessApi.listBankLinks(), loadBankLinks()),
    tradeTickets: await safeRemote(() => marketAccessApi.listTradeTickets(), loadTradeTickets())
  };
}

export async function loadScreeningWorkspace() {
  const [ruleset, runs] = await Promise.all([
    safeRemote(() => shariahApi.getRuleset(), DEFAULT_RULESET),
    safeRemote(() => shariahApi.listScreenings({ limit: 10 }), [])
  ]);

  return {
    ruleset,
    runs: mergeRuns(runs),
    trendingSymbols,
    settings: loadSettings(),
    bankLinks: await safeRemote(() => marketAccessApi.listBankLinks(), loadBankLinks())
  };
}

export async function createScreeningRun(input: SecurityScreeningInput) {
  try {
    const run = await shariahApi.createScreening(input);
    cacheRun(run);
    return {
      run,
      source: "api" as const
    };
  } catch {
    const localRun = createLocalRun(input, mergeRuns([]));
    cacheRun(localRun);
    return {
      run: localRun,
      source: "local" as const
    };
  }
}

export async function loadRunDetails(runId: string) {
  const cached = getCachedRunById(runId);

  if (cached) {
    return cached;
  }

  const remoteRuns = await safeRemote(() => shariahApi.listScreenings({ limit: 24 }), []);
  return mergeRuns(remoteRuns).find((run) => run.id === runId) ?? null;
}

export async function estimatePurification(runId: string, input: PurificationEstimateInput) {
  const run = await loadRunDetails(runId);

  if (!run) {
    return null;
  }

  try {
    return await shariahApi.estimatePurification(runId, input);
  } catch {
    return estimatePurificationLocally(run, input);
  }
}

export async function loadPortfolioData() {
  const runs = await safeRemote(() => shariahApi.listScreenings({ limit: 20 }), []);

  return {
    holdings: loadPortfolio(),
    runs: mergeRuns(runs),
    bankLinks: await safeRemote(() => marketAccessApi.listBankLinks(), loadBankLinks()),
    tradeTickets: await safeRemote(() => marketAccessApi.listTradeTickets(), loadTradeTickets())
  };
}

export async function loadWatchlistData() {
  const runs = await safeRemote(() => shariahApi.listScreenings({ limit: 20 }), []);

  return {
    watchlist: loadWatchlist(),
    runs: mergeRuns(runs),
    trendingSymbols,
    bankLinks: await safeRemote(() => marketAccessApi.listBankLinks(), loadBankLinks())
  };
}

export async function loadPurificationData() {
  const runs = await safeRemote(() => shariahApi.listScreenings({ limit: 20 }), []);

  return {
    runs: mergeRuns(runs),
    portfolio: loadPortfolio()
  };
}

export async function loadSettingsData() {
  return {
    settings: loadSettings(),
    connectors: await safeRemote(() => shariahApi.getConnectors(), []),
    bankLinks: await safeRemote(() => marketAccessApi.listBankLinks(), loadBankLinks()),
    tradeTickets: await safeRemote(() => marketAccessApi.listTradeTickets(), loadTradeTickets())
  };
}

export function getNotifications(): NotificationItem[] {
  return mockNotifications;
}

export function getTrendingSymbols(): TrendSymbol[] {
  return trendingSymbols;
}

export function getRulesetSnapshot(): ShariahRuleset {
  return DEFAULT_RULESET;
}

export function getProjectPhaseSnapshot(): ProjectPhase[] {
  return DEFAULT_PROJECT_PHASES;
}

export function previewScreening(input: SecurityScreeningInput) {
  return screenSecurityLocally(input);
}
