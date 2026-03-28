import {
  PROHIBITED_ACTIVITY_CATEGORIES,
  SHARIAH_RULESET,
  type ProhibitedActivityCategoryId
} from "./ruleset.ts";
import {
  validateProhibitedActivityConsistency,
  validateRevenueSegments,
  validateSectorClassifications,
  type IssuerRevenueSegment,
  type IssuerSectorClassification
} from "./businessProfile.ts";
import {
  buildPurificationGuidance,
  type PurificationGuidance
} from "./purification.ts";

export interface ProhibitedBusinessActivityExposure {
  category: ProhibitedActivityCategoryId;
  revenueShare: number;
  notes?: string;
}

export interface IssuerFinancials {
  totalAssets: number;
  totalDebt: number;
  cashAndInterestBearingItems: number;
  accountsReceivable: number;
  totalRevenue: number;
  nonCompliantIncome: number;
}

export type ScreeningSourceType =
  | "company_filing"
  | "market_data"
  | "manual_research"
  | "index_methodology";

export type ScreeningSourceCoverageArea = "business_activity" | "financials";

export interface ScreeningDataSource {
  sourceType: ScreeningSourceType;
  provider: string;
  documentName: string;
  asOfDate: string;
  reference: string;
  referenceUrl?: string;
  covers: ScreeningSourceCoverageArea[];
}

export interface SecurityScreeningInput {
  symbol: string;
  companyName: string;
  asOfDate: string;
  primaryBusinessActivity: string;
  dataSources: ScreeningDataSource[];
  sectorClassifications?: IssuerSectorClassification[];
  revenueSegments?: IssuerRevenueSegment[];
  prohibitedBusinessActivities: ProhibitedBusinessActivityExposure[];
  financials: IssuerFinancials;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export type ValidationResult =
  | {
      ok: true;
      data: SecurityScreeningInput;
    }
  | {
      ok: false;
      issues: ValidationIssue[];
    };

export interface ScreeningRatios {
  debtToAssets: number;
  cashAndInterestBearingToAssets: number;
  receivablesPlusCashToAssets: number;
  nonCompliantIncomeToRevenue: number;
}

export type ScreeningCheckCode =
  | "BUSINESS_ACTIVITY_CONVENTIONAL_FINANCE_LIMIT"
  | "BUSINESS_ACTIVITY_ALCOHOL_AND_INTOXICANTS_LIMIT"
  | "BUSINESS_ACTIVITY_PORK_AND_NON_HALAL_FOOD_LIMIT"
  | "BUSINESS_ACTIVITY_ENTERTAINMENT_LIMIT"
  | "BUSINESS_ACTIVITY_TOBACCO_LIMIT"
  | "BUSINESS_ACTIVITY_WEAPONS_AND_DEFENCE_LIMIT"
  | "FINANCIAL_RATIO_DEBT_TO_ASSETS"
  | "FINANCIAL_RATIO_CASH_AND_INTEREST_BEARING_TO_ASSETS"
  | "FINANCIAL_RATIO_RECEIVABLES_PLUS_CASH_TO_ASSETS"
  | "FINANCIAL_RATIO_NON_COMPLIANT_INCOME_TO_REVENUE";

export interface ScreeningCheck {
  code: ScreeningCheckCode;
  area: "business_activity" | "financial_ratio";
  label: string;
  passed: boolean;
  actual: number;
  threshold: number;
  operator: "<" | "<=";
  details: string;
}

export interface ScreeningSourceCoverageSummary {
  complete: boolean;
  providers: string[];
  totalSources: number;
  coveredAreas: ScreeningSourceCoverageArea[];
  missingAreas: ScreeningSourceCoverageArea[];
}

export interface ScreeningResult {
  symbol: string;
  companyName: string;
  asOfDate: string;
  primaryBusinessActivity: string;
  rulesetVersion: string;
  benchmark: string;
  compliant: boolean;
  sourceCoverage: ScreeningSourceCoverageSummary;
  ratios: ScreeningRatios;
  purificationGuidance: PurificationGuidance;
  checks: ScreeningCheck[];
  failedChecks: ScreeningCheck[];
}

const BUSINESS_ACTIVITY_CODES: Record<
  ProhibitedActivityCategoryId,
  ScreeningCheckCode
> = {
  conventional_finance: "BUSINESS_ACTIVITY_CONVENTIONAL_FINANCE_LIMIT",
  alcohol_and_intoxicants: "BUSINESS_ACTIVITY_ALCOHOL_AND_INTOXICANTS_LIMIT",
  pork_and_non_halal_food: "BUSINESS_ACTIVITY_PORK_AND_NON_HALAL_FOOD_LIMIT",
  entertainment: "BUSINESS_ACTIVITY_ENTERTAINMENT_LIMIT",
  tobacco: "BUSINESS_ACTIVITY_TOBACCO_LIMIT",
  weapons_and_defence: "BUSINESS_ACTIVITY_WEAPONS_AND_DEFENCE_LIMIT"
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isValidUrl(value: string): boolean {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function addIssue(issues: ValidationIssue[], field: string, message: string) {
  issues.push({ field, message });
}

function validateFinancials(
  rawValue: unknown,
  issues: ValidationIssue[]
): IssuerFinancials | null {
  if (!isRecord(rawValue)) {
    addIssue(issues, "financials", "Financial data is required.");
    return null;
  }

  const totalAssets = rawValue.totalAssets;
  const totalDebt = rawValue.totalDebt;
  const cashAndInterestBearingItems = rawValue.cashAndInterestBearingItems;
  const accountsReceivable = rawValue.accountsReceivable;
  const totalRevenue = rawValue.totalRevenue;
  const nonCompliantIncome = rawValue.nonCompliantIncome;

  if (!isFiniteNumber(totalAssets) || totalAssets <= 0) {
    addIssue(issues, "financials.totalAssets", "totalAssets must be a positive number.");
  }

  if (!isFiniteNumber(totalRevenue) || totalRevenue <= 0) {
    addIssue(issues, "financials.totalRevenue", "totalRevenue must be a positive number.");
  }

  const nonNegativeFields: Array<[string, unknown]> = [
    ["financials.totalDebt", totalDebt],
    ["financials.cashAndInterestBearingItems", cashAndInterestBearingItems],
    ["financials.accountsReceivable", accountsReceivable],
    ["financials.nonCompliantIncome", nonCompliantIncome]
  ];

  for (const [field, value] of nonNegativeFields) {
    if (!isFiniteNumber(value) || value < 0) {
      addIssue(issues, field, `${field.split(".").at(-1)} must be a non-negative number.`);
    }
  }

  if (issues.length > 0) {
    return null;
  }

  return {
    totalAssets,
    totalDebt,
    cashAndInterestBearingItems,
    accountsReceivable,
    totalRevenue,
    nonCompliantIncome
  };
}

function validateBusinessActivities(
  rawValue: unknown,
  issues: ValidationIssue[]
): ProhibitedBusinessActivityExposure[] | null {
  if (!Array.isArray(rawValue)) {
    addIssue(
      issues,
      "prohibitedBusinessActivities",
      "prohibitedBusinessActivities must be an array."
    );
    return null;
  }

  const allowedCategories = new Set(
    PROHIBITED_ACTIVITY_CATEGORIES.map((category) => category.id)
  );
  const exposures: ProhibitedBusinessActivityExposure[] = [];
  let totalProhibitedRevenueShare = 0;

  rawValue.forEach((entry, index) => {
    if (!isRecord(entry)) {
      addIssue(
        issues,
        `prohibitedBusinessActivities[${index}]`,
        "Each activity entry must be an object."
      );
      return;
    }

    const { category, revenueShare, notes } = entry;

    if (typeof category !== "string" || !allowedCategories.has(category)) {
      addIssue(
        issues,
        `prohibitedBusinessActivities[${index}].category`,
        "category must be a supported prohibited activity identifier."
      );
      return;
    }

    if (!isFiniteNumber(revenueShare) || revenueShare < 0 || revenueShare > 1) {
      addIssue(
        issues,
        `prohibitedBusinessActivities[${index}].revenueShare`,
        "revenueShare must be a ratio between 0 and 1."
      );
      return;
    }

    if (notes !== undefined && !isNonEmptyString(notes)) {
      addIssue(
        issues,
        `prohibitedBusinessActivities[${index}].notes`,
        "notes must be a non-empty string when provided."
      );
      return;
    }

    exposures.push({
      category: category as ProhibitedActivityCategoryId,
      revenueShare,
      notes: typeof notes === "string" ? notes.trim() : undefined
    });

    totalProhibitedRevenueShare += revenueShare;
  });

  if (totalProhibitedRevenueShare > 1) {
    addIssue(
      issues,
      "prohibitedBusinessActivities",
      "Combined prohibited revenueShare cannot exceed 1."
    );
  }

  return issues.length > 0 ? null : exposures;
}

function validateDataSources(
  rawValue: unknown,
  issues: ValidationIssue[]
): ScreeningDataSource[] | null {
  if (!Array.isArray(rawValue) || rawValue.length === 0) {
    addIssue(
      issues,
      "dataSources",
      "dataSources must be a non-empty array."
    );
    return null;
  }

  const allowedSourceTypes = new Set<ScreeningSourceType>([
    "company_filing",
    "market_data",
    "manual_research",
    "index_methodology"
  ]);
  const allowedCoverageAreas = new Set<ScreeningSourceCoverageArea>([
    "business_activity",
    "financials"
  ]);
  const sources: ScreeningDataSource[] = [];
  const coveredAreas = new Set<ScreeningSourceCoverageArea>();

  rawValue.forEach((entry, index) => {
    if (!isRecord(entry)) {
      addIssue(issues, `dataSources[${index}]`, "Each data source entry must be an object.");
      return;
    }

    const sourceType = entry.sourceType;
    const provider = entry.provider;
    const documentName = entry.documentName;
    const asOfDate = entry.asOfDate;
    const reference = entry.reference;
    const referenceUrl = entry.referenceUrl;
    const covers = entry.covers;

    if (typeof sourceType !== "string" || !allowedSourceTypes.has(sourceType as ScreeningSourceType)) {
      addIssue(
        issues,
        `dataSources[${index}].sourceType`,
        "sourceType must be a supported source type."
      );
    }

    if (!isNonEmptyString(provider)) {
      addIssue(issues, `dataSources[${index}].provider`, "provider is required.");
    }

    if (!isNonEmptyString(documentName)) {
      addIssue(
        issues,
        `dataSources[${index}].documentName`,
        "documentName is required."
      );
    }

    if (!isNonEmptyString(asOfDate) || Number.isNaN(Date.parse(asOfDate))) {
      addIssue(
        issues,
        `dataSources[${index}].asOfDate`,
        "asOfDate must be an ISO-compatible date string."
      );
    }

    if (!isNonEmptyString(reference)) {
      addIssue(
        issues,
        `dataSources[${index}].reference`,
        "reference is required."
      );
    }

    if (referenceUrl !== undefined) {
      if (!isNonEmptyString(referenceUrl) || !isValidUrl(referenceUrl)) {
        addIssue(
          issues,
          `dataSources[${index}].referenceUrl`,
          "referenceUrl must be a valid absolute URL when provided."
        );
      }
    }

    if (!Array.isArray(covers) || covers.length === 0) {
      addIssue(
        issues,
        `dataSources[${index}].covers`,
        "covers must be a non-empty array."
      );
      return;
    }

    const normalizedCovers: ScreeningSourceCoverageArea[] = [];

    covers.forEach((value, coverageIndex) => {
      if (
        typeof value !== "string" ||
        !allowedCoverageAreas.has(value as ScreeningSourceCoverageArea)
      ) {
        addIssue(
          issues,
          `dataSources[${index}].covers[${coverageIndex}]`,
          "covers entries must be supported coverage areas."
        );
        return;
      }

      const area = value as ScreeningSourceCoverageArea;

      if (!normalizedCovers.includes(area)) {
        normalizedCovers.push(area);
        coveredAreas.add(area);
      }
    });

    if (issues.length > 0) {
      return;
    }

    sources.push({
      sourceType: sourceType as ScreeningSourceType,
      provider: provider.trim(),
      documentName: documentName.trim(),
      asOfDate,
      reference: reference.trim(),
      referenceUrl: typeof referenceUrl === "string" ? referenceUrl.trim() : undefined,
      covers: normalizedCovers
    });
  });

  for (const requiredArea of ["business_activity", "financials"] as const) {
    if (!coveredAreas.has(requiredArea)) {
      addIssue(
        issues,
        "dataSources",
        `dataSources must cover ${requiredArea}.`
      );
    }
  }

  return issues.length > 0 ? null : sources;
}

export function validateSecurityScreeningInput(input: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (!isRecord(input)) {
    return {
      ok: false,
      issues: [
        {
          field: "body",
          message: "Request body must be a JSON object."
        }
      ]
    };
  }

  const symbol = input.symbol;
  const companyName = input.companyName;
  const asOfDate = input.asOfDate;
  const primaryBusinessActivity = input.primaryBusinessActivity;

  if (!isNonEmptyString(symbol)) {
    addIssue(issues, "symbol", "symbol is required.");
  }

  if (!isNonEmptyString(companyName)) {
    addIssue(issues, "companyName", "companyName is required.");
  }

  if (!isNonEmptyString(asOfDate) || Number.isNaN(Date.parse(asOfDate))) {
    addIssue(issues, "asOfDate", "asOfDate must be an ISO-compatible date string.");
  }

  if (!isNonEmptyString(primaryBusinessActivity)) {
    addIssue(
      issues,
      "primaryBusinessActivity",
      "primaryBusinessActivity is required."
    );
  }

  const prohibitedBusinessActivities = validateBusinessActivities(
    input.prohibitedBusinessActivities,
    issues
  );
  const sectorClassifications = validateSectorClassifications(
    input.sectorClassifications,
    issues
  );
  const revenueSegments = validateRevenueSegments(input.revenueSegments, issues);
  const dataSources = validateDataSources(input.dataSources, issues);
  const financials = validateFinancials(input.financials, issues);

  if (
    prohibitedBusinessActivities &&
    revenueSegments &&
    revenueSegments.length > 0
  ) {
    validateProhibitedActivityConsistency(
      issues,
      prohibitedBusinessActivities,
      revenueSegments
    );
  }

  if (
    issues.length > 0 ||
    !prohibitedBusinessActivities ||
    !financials ||
    !dataSources
  ) {
    return {
      ok: false,
      issues
    };
  }

  return {
    ok: true,
    data: {
      symbol: symbol.trim().toUpperCase(),
      companyName: companyName.trim(),
      asOfDate,
      primaryBusinessActivity: primaryBusinessActivity.trim(),
      dataSources,
      sectorClassifications,
      revenueSegments,
      prohibitedBusinessActivities,
      financials
    }
  };
}

function buildRevenueShareLookup(
  exposures: ProhibitedBusinessActivityExposure[]
): Map<ProhibitedActivityCategoryId, number> {
  const revenueByCategory = new Map<ProhibitedActivityCategoryId, number>();

  for (const exposure of exposures) {
    const current = revenueByCategory.get(exposure.category) ?? 0;
    revenueByCategory.set(exposure.category, current + exposure.revenueShare);
  }

  return revenueByCategory;
}

function calculateRatios(financials: IssuerFinancials): ScreeningRatios {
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

function buildSourceCoverageSummary(
  dataSources: ScreeningDataSource[]
): ScreeningSourceCoverageSummary {
  const providers = [...new Set(dataSources.map((source) => source.provider))].sort();
  const coveredAreas = [
    ...new Set(dataSources.flatMap((source) => source.covers))
  ].sort() as ScreeningSourceCoverageArea[];
  const requiredAreas: ScreeningSourceCoverageArea[] = [
    "business_activity",
    "financials"
  ];
  const missingAreas = requiredAreas.filter((area) => !coveredAreas.includes(area));

  return {
    complete: missingAreas.length === 0,
    providers,
    totalSources: dataSources.length,
    coveredAreas,
    missingAreas
  };
}

function buildBusinessActivityChecks(
  input: SecurityScreeningInput
): ScreeningCheck[] {
  const revenueByCategory = buildRevenueShareLookup(input.prohibitedBusinessActivities);

  return PROHIBITED_ACTIVITY_CATEGORIES.map((category) => {
    const actual = revenueByCategory.get(category.id) ?? 0;
    const threshold = SHARIAH_RULESET.prohibitedActivityThreshold;

    return {
      code: BUSINESS_ACTIVITY_CODES[category.id],
      area: "business_activity",
      label: category.label,
      passed: actual <= threshold,
      actual,
      threshold,
      operator: "<=",
      details: `${category.label} revenue share must not exceed ${threshold}.`
    };
  });
}

function buildFinancialChecks(ratios: ScreeningRatios): ScreeningCheck[] {
  const thresholds = SHARIAH_RULESET.financialRatioThresholds;

  return [
    {
      code: "FINANCIAL_RATIO_DEBT_TO_ASSETS",
      area: "financial_ratio",
      label: "Debt to assets",
      passed: ratios.debtToAssets < thresholds.debtToAssets,
      actual: ratios.debtToAssets,
      threshold: thresholds.debtToAssets,
      operator: "<",
      details: "Debt to assets must remain below the ruleset limit."
    },
    {
      code: "FINANCIAL_RATIO_CASH_AND_INTEREST_BEARING_TO_ASSETS",
      area: "financial_ratio",
      label: "Cash and interest-bearing items to assets",
      passed: ratios.cashAndInterestBearingToAssets < thresholds.cashAndInterestBearingToAssets,
      actual: ratios.cashAndInterestBearingToAssets,
      threshold: thresholds.cashAndInterestBearingToAssets,
      operator: "<",
      details: "Cash and interest-bearing items to assets must remain below the ruleset limit."
    },
    {
      code: "FINANCIAL_RATIO_RECEIVABLES_PLUS_CASH_TO_ASSETS",
      area: "financial_ratio",
      label: "Receivables plus cash to assets",
      passed: ratios.receivablesPlusCashToAssets < thresholds.receivablesPlusCashToAssets,
      actual: ratios.receivablesPlusCashToAssets,
      threshold: thresholds.receivablesPlusCashToAssets,
      operator: "<",
      details: "Receivables plus cash to assets must remain below the ruleset limit."
    },
    {
      code: "FINANCIAL_RATIO_NON_COMPLIANT_INCOME_TO_REVENUE",
      area: "financial_ratio",
      label: "Non-compliant income to revenue",
      passed: ratios.nonCompliantIncomeToRevenue <= thresholds.nonCompliantIncomeToRevenue,
      actual: ratios.nonCompliantIncomeToRevenue,
      threshold: thresholds.nonCompliantIncomeToRevenue,
      operator: "<=",
      details: "Non-compliant income to revenue must not exceed the ruleset limit."
    }
  ];
}

export function screenSecurity(input: SecurityScreeningInput): ScreeningResult {
  const ratios = calculateRatios(input.financials);
  const sourceCoverage = buildSourceCoverageSummary(input.dataSources);
  const purificationGuidance = buildPurificationGuidance(
    ratios.nonCompliantIncomeToRevenue
  );
  const checks = [
    ...buildBusinessActivityChecks(input),
    ...buildFinancialChecks(ratios)
  ];
  const failedChecks = checks.filter((check) => !check.passed);

  return {
    symbol: input.symbol,
    companyName: input.companyName,
    asOfDate: input.asOfDate,
    primaryBusinessActivity: input.primaryBusinessActivity,
    rulesetVersion: SHARIAH_RULESET.version,
    benchmark: SHARIAH_RULESET.methodology.benchmark,
    compliant: failedChecks.length === 0,
    sourceCoverage,
    ratios,
    purificationGuidance,
    checks,
    failedChecks
  };
}
