import { DEFAULT_PROHIBITED_ACTIVITIES, DEFAULT_RULESET } from "@/lib/ruleset";
import type {
  ProhibitedActivityCategoryId,
  PurificationEstimateInput,
  PurificationEstimateResult,
  ScreeningCheck,
  ScreeningCheckCode,
  ScreeningRatios,
  ScreeningResult,
  ScreeningRunRecord,
  ScreeningSourceCoverageArea,
  ScreeningSourceCoverageSummary,
  SecurityScreeningInput
} from "@/types/shariah";

const BUSINESS_ACTIVITY_CODES: Record<ProhibitedActivityCategoryId, ScreeningCheckCode> = {
  conventional_finance: "BUSINESS_ACTIVITY_CONVENTIONAL_FINANCE_LIMIT",
  alcohol_and_intoxicants: "BUSINESS_ACTIVITY_ALCOHOL_AND_INTOXICANTS_LIMIT",
  pork_and_non_halal_food: "BUSINESS_ACTIVITY_PORK_AND_NON_HALAL_FOOD_LIMIT",
  entertainment: "BUSINESS_ACTIVITY_ENTERTAINMENT_LIMIT",
  tobacco: "BUSINESS_ACTIVITY_TOBACCO_LIMIT",
  weapons_and_defence: "BUSINESS_ACTIVITY_WEAPONS_AND_DEFENCE_LIMIT"
};

function addMonths(date: string, months: number) {
  const next = new Date(date);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next.toISOString().slice(0, 10);
}

function diffDays(date: string, now = new Date()) {
  const reviewDate = new Date(date).getTime();
  return Math.ceil((reviewDate - now.getTime()) / (1000 * 60 * 60 * 24));
}

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Math.random().toString(16).slice(2)}`;
}

function buildSourceCoverageSummary(
  input: SecurityScreeningInput
): ScreeningSourceCoverageSummary {
  const providers = [...new Set(input.dataSources.map((source) => source.provider))].sort();
  const coveredAreas = [
    ...new Set(input.dataSources.flatMap((source) => source.covers))
  ].sort() as ScreeningSourceCoverageArea[];
  const missingAreas = (["business_activity", "financials"] as const).filter(
    (area) => !coveredAreas.includes(area)
  );

  return {
    complete: missingAreas.length === 0,
    providers,
    totalSources: input.dataSources.length,
    coveredAreas,
    missingAreas
  };
}

export function calculateRatios(input: SecurityScreeningInput): ScreeningRatios {
  const { financials } = input;

  return {
    debtToAssets: financials.totalDebt / financials.totalAssets,
    cashAndInterestBearingToAssets:
      financials.cashAndInterestBearingItems / financials.totalAssets,
    receivablesPlusCashToAssets:
      (financials.accountsReceivable + financials.cashAndInterestBearingItems) /
      financials.totalAssets,
    nonCompliantIncomeToRevenue:
      financials.nonCompliantIncome / financials.totalRevenue
  };
}

function buildBusinessActivityChecks(input: SecurityScreeningInput): ScreeningCheck[] {
  const threshold = DEFAULT_RULESET.prohibitedActivityThreshold;

  return DEFAULT_PROHIBITED_ACTIVITIES.map((activity) => {
    const actual =
      input.prohibitedBusinessActivities.find((item) => item.category === activity.id)?.revenueShare ??
      0;

    return {
      code: BUSINESS_ACTIVITY_CODES[activity.id],
      area: "business_activity",
      label: activity.label,
      passed: actual <= threshold,
      actual,
      threshold,
      operator: "<=",
      details: `${activity.label} revenue share must not exceed ${threshold * 100}%.`
    };
  });
}

function buildFinancialChecks(ratios: ScreeningRatios): ScreeningCheck[] {
  const thresholds = DEFAULT_RULESET.financialRatioThresholds;

  return [
    {
      code: "FINANCIAL_RATIO_DEBT_TO_ASSETS",
      area: "financial_ratio",
      label: "Debt to assets",
      passed: ratios.debtToAssets < thresholds.debtToAssets,
      actual: ratios.debtToAssets,
      threshold: thresholds.debtToAssets,
      operator: "<",
      details: "Debt to assets must remain below the benchmark threshold."
    },
    {
      code: "FINANCIAL_RATIO_CASH_AND_INTEREST_BEARING_TO_ASSETS",
      area: "financial_ratio",
      label: "Cash and interest-bearing items",
      passed: ratios.cashAndInterestBearingToAssets < thresholds.cashAndInterestBearingToAssets,
      actual: ratios.cashAndInterestBearingToAssets,
      threshold: thresholds.cashAndInterestBearingToAssets,
      operator: "<",
      details: "Cash and interest-bearing items to assets must remain below the benchmark threshold."
    },
    {
      code: "FINANCIAL_RATIO_RECEIVABLES_PLUS_CASH_TO_ASSETS",
      area: "financial_ratio",
      label: "Receivables plus cash",
      passed: ratios.receivablesPlusCashToAssets < thresholds.receivablesPlusCashToAssets,
      actual: ratios.receivablesPlusCashToAssets,
      threshold: thresholds.receivablesPlusCashToAssets,
      operator: "<",
      details: "Receivables plus cash to assets must remain below the benchmark threshold."
    },
    {
      code: "FINANCIAL_RATIO_NON_COMPLIANT_INCOME_TO_REVENUE",
      area: "financial_ratio",
      label: "Non-compliant income",
      passed: ratios.nonCompliantIncomeToRevenue <= thresholds.nonCompliantIncomeToRevenue,
      actual: ratios.nonCompliantIncomeToRevenue,
      threshold: thresholds.nonCompliantIncomeToRevenue,
      operator: "<=",
      details: "Impure income to revenue must not exceed the benchmark threshold."
    }
  ];
}

function buildPurificationGuidance(nonCompliantIncomeToRevenue: number) {
  if (nonCompliantIncomeToRevenue <= 0) {
    return {
      required: false,
      purificationRate: 0,
      formula: "gross_distribution_amount * non_compliant_income_to_revenue" as const,
      notes: "No purification is indicated because non-compliant income is zero."
    };
  }

  return {
    required: true,
    purificationRate: nonCompliantIncomeToRevenue,
    formula: "gross_distribution_amount * non_compliant_income_to_revenue" as const,
    notes:
      "Estimated purification is calculated by applying the non-compliant income ratio to gross distributions."
  };
}

export function screenSecurityLocally(input: SecurityScreeningInput): ScreeningResult {
  const ratios = calculateRatios(input);
  const checks = [...buildBusinessActivityChecks(input), ...buildFinancialChecks(ratios)];
  const failedChecks = checks.filter((check) => !check.passed);

  return {
    symbol: input.symbol,
    companyName: input.companyName,
    asOfDate: input.asOfDate,
    primaryBusinessActivity: input.primaryBusinessActivity,
    rulesetVersion: DEFAULT_RULESET.version,
    benchmark: DEFAULT_RULESET.methodology.benchmark,
    compliant: failedChecks.length === 0,
    sourceCoverage: buildSourceCoverageSummary(input),
    ratios,
    purificationGuidance: buildPurificationGuidance(ratios.nonCompliantIncomeToRevenue),
    checks,
    failedChecks
  };
}

function buildComparison(previousRun: ScreeningRunRecord, nextResult: ScreeningResult) {
  const previousFailed = new Set(previousRun.result.failedChecks.map((check) => check.code));
  const nextFailed = new Set(nextResult.failedChecks.map((check) => check.code));

  return {
    previousRunId: previousRun.id,
    complianceChanged: previousRun.result.compliant !== nextResult.compliant,
    newlyFailedChecks: [...nextFailed].filter((code) => !previousFailed.has(code)),
    resolvedFailedChecks: [...previousFailed].filter((code) => !nextFailed.has(code))
  };
}

export function createLocalRun(
  input: SecurityScreeningInput,
  existingRuns: ScreeningRunRecord[] = [],
  options?: {
    id?: string;
    createdAt?: string;
    reviewDecision?: ScreeningRunRecord["reviewDecision"];
    reviewDecisionHistory?: ScreeningRunRecord["reviewDecisionHistory"];
    reviewStatus?: ScreeningRunRecord["reviewStatus"];
  }
): ScreeningRunRecord {
  const createdAt = options?.createdAt ?? new Date().toISOString();
  const result = screenSecurityLocally(input);
  const previousRun = existingRuns
    .filter((run) => run.input.symbol === input.symbol && run.reviewStatus === "current")
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  const nextReviewDate = addMonths(input.asOfDate, DEFAULT_RULESET.reviewPolicy.intervalMonths);
  const daysUntilReviewDate = diffDays(nextReviewDate);
  const reviewState = daysUntilReviewDate < 0 ? "due" : "scheduled";

  return {
    id: options?.id ?? createId("run"),
    createdAt,
    input,
    result,
    review: {
      cadence: "quarterly",
      asOfDate: input.asOfDate,
      nextReviewDate,
      reviewState,
      reviewDue: reviewState === "due",
      daysUntilReviewDate
    },
    reviewDecision:
      options?.reviewDecision ?? {
        status: "pending"
      },
    reviewDecisionHistory: options?.reviewDecisionHistory ?? [],
    reviewStatus: options?.reviewStatus ?? "current",
    comparisonToPrevious: previousRun ? buildComparison(previousRun, result) : undefined
  };
}

export function estimatePurificationLocally(
  run: ScreeningRunRecord,
  input: PurificationEstimateInput
): PurificationEstimateResult {
  const rate = run.result.purificationGuidance.purificationRate;
  const breakdown = input.distributions.map((distribution) => {
    const grossDistributionTotal = distribution.grossAmountPerShare * input.shareCount;
    const estimatedPurificationPerShare = distribution.grossAmountPerShare * rate;
    const estimatedPurificationTotal = estimatedPurificationPerShare * input.shareCount;

    return {
      reference: distribution.reference,
      grossAmountPerShare: distribution.grossAmountPerShare,
      grossDistributionTotal,
      estimatedPurificationPerShare,
      estimatedPurificationTotal
    };
  });

  return {
    runId: run.id,
    symbol: run.input.symbol,
    companyName: run.input.companyName,
    asOfDate: run.input.asOfDate,
    currency: input.currency,
    shareCount: input.shareCount,
    purificationRequired: rate > 0,
    purificationRate: rate,
    estimatedGrossDistributionTotal: breakdown.reduce(
      (total, item) => total + item.grossDistributionTotal,
      0
    ),
    estimatedPurificationTotal: breakdown.reduce(
      (total, item) => total + item.estimatedPurificationTotal,
      0
    ),
    breakdown
  };
}
