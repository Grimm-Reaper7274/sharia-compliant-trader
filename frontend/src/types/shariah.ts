export type ScreeningSourceType =
  | "company_filing"
  | "market_data"
  | "manual_research"
  | "index_methodology";

export type ScreeningSourceCoverageArea = "business_activity" | "financials";

export type ProhibitedActivityCategoryId =
  | "conventional_finance"
  | "alcohol_and_intoxicants"
  | "pork_and_non_halal_food"
  | "entertainment"
  | "tobacco"
  | "weapons_and_defence";

export interface ScreeningDataSource {
  sourceType: ScreeningSourceType;
  provider: string;
  documentName: string;
  asOfDate: string;
  reference: string;
  referenceUrl?: string;
  covers: ScreeningSourceCoverageArea[];
}

export interface IssuerSectorClassification {
  scheme: string;
  code: string;
  label: string;
  isPrimary: boolean;
}

export interface IssuerRevenueSegment {
  name: string;
  businessActivity: string;
  revenueShare: number;
  prohibitedCategory?: ProhibitedActivityCategoryId;
}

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

export interface ScreeningRatios {
  debtToAssets: number;
  cashAndInterestBearingToAssets: number;
  receivablesPlusCashToAssets: number;
  nonCompliantIncomeToRevenue: number;
}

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

export interface PurificationGuidance {
  required: boolean;
  purificationRate: number;
  formula: "gross_distribution_amount * non_compliant_income_to_revenue";
  notes: string;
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

export type ScreeningRunReviewStatus = "current" | "superseded";
export type ScreeningRunReviewState = "scheduled" | "due";
export type ScreeningRunDecisionStatus = "pending" | "approved" | "rejected";
export type ScreeningRunReviewerRole = "analyst" | "scholar";

export interface ScreeningRunComparison {
  previousRunId: string;
  complianceChanged: boolean;
  newlyFailedChecks: ScreeningCheckCode[];
  resolvedFailedChecks: ScreeningCheckCode[];
}

export interface ScreeningRunDecision {
  status: ScreeningRunDecisionStatus;
  reviewerRole?: ScreeningRunReviewerRole;
  reviewerName?: string;
  reviewedAt?: string;
  notes?: string;
}

export interface ScreeningRunReviewMetadata {
  cadence: "quarterly";
  asOfDate: string;
  nextReviewDate: string;
  reviewState: ScreeningRunReviewState;
  reviewDue: boolean;
  daysUntilReviewDate: number;
}

export interface ScreeningRunDecisionHistoryEntry {
  status: "approved" | "rejected";
  reviewerRole: ScreeningRunReviewerRole;
  reviewerName: string;
  reviewedAt: string;
  notes?: string;
}

export interface ScreeningRunRecord {
  id: string;
  createdAt: string;
  input: SecurityScreeningInput;
  result: ScreeningResult;
  review: ScreeningRunReviewMetadata;
  reviewDecision: ScreeningRunDecision;
  reviewDecisionHistory: ScreeningRunDecisionHistoryEntry[];
  reviewStatus: ScreeningRunReviewStatus;
  supersededByRunId?: string;
  comparisonToPrevious?: ScreeningRunComparison;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface PurificationEstimateDistributionInput {
  reference: string;
  grossAmountPerShare: number;
}

export interface PurificationEstimateInput {
  shareCount: number;
  currency: string;
  distributions: PurificationEstimateDistributionInput[];
}

export interface PurificationEstimateDistribution {
  reference: string;
  grossAmountPerShare: number;
  grossDistributionTotal: number;
  estimatedPurificationPerShare: number;
  estimatedPurificationTotal: number;
}

export interface PurificationEstimateResult {
  runId: string;
  symbol: string;
  companyName: string;
  asOfDate: string;
  currency: string;
  shareCount: number;
  purificationRequired: boolean;
  purificationRate: number;
  estimatedGrossDistributionTotal: number;
  estimatedPurificationTotal: number;
  breakdown: PurificationEstimateDistribution[];
}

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

export interface ReviewPolicy {
  cadence: "quarterly";
  intervalMonths: number;
}

export interface FinancialRatioThresholds {
  debtToAssets: number;
  cashAndInterestBearingToAssets: number;
  receivablesPlusCashToAssets: number;
  nonCompliantIncomeToRevenue: number;
}

export interface ProhibitedActivityCategory {
  id: ProhibitedActivityCategoryId;
  label: string;
  description: string;
}

export interface ShariahRuleset {
  version: string;
  status: "draft" | "active";
  assetClass: string;
  methodology: RulesetMethodology;
  reviewPolicy: ReviewPolicy;
  prohibitedActivityThreshold: number;
  prohibitedActivities: ProhibitedActivityCategory[];
  financialRatioThresholds: FinancialRatioThresholds;
  notes: string[];
  screeningAreas: RulesetArea[];
}

export type ProjectPhaseStatus = "in_progress" | "pending" | "completed";

export interface ProjectPhase {
  id: string;
  name: string;
  status: ProjectPhaseStatus;
  summary: string;
}

export type RescreenJobStatus = "awaiting_input" | "completed";

export interface RescreenJob {
  id: string;
  symbol: string;
  status: RescreenJobStatus;
  createdAt: string;
  sourceRunId: string;
  sourceRunAsOfDate: string;
  completedRunId?: string;
  completedRunAsOfDate?: string;
}

export interface RescreenSchedulerState {
  enabled: boolean;
  started: boolean;
  intervalMs: number;
  totalRuns: number;
  totalSuccessfulRuns: number;
  totalFailedRuns: number;
  totalSkippedRuns: number;
  lastErrorMessage?: string;
}

export interface ConnectorDescriptor {
  id: string;
  name: string;
  description: string;
  transport: string;
}

export interface ApiErrorPayload {
  error: string;
  message: string;
  issues?: ValidationIssue[];
}
