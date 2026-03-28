import type { ScreeningResult, ValidationIssue } from "./screener.ts";

export interface PurificationGuidance {
  required: boolean;
  purificationRate: number;
  formula: "gross_distribution_amount * non_compliant_income_to_revenue";
  notes: string;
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

export type PurificationEstimateValidationResult =
  | {
      ok: true;
      data: PurificationEstimateInput;
    }
  | {
      ok: false;
      issues: ValidationIssue[];
    };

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFinitePositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function addIssue(issues: ValidationIssue[], field: string, message: string) {
  issues.push({ field, message });
}

export function buildPurificationGuidance(
  nonCompliantIncomeToRevenue: number
): PurificationGuidance {
  if (nonCompliantIncomeToRevenue <= 0) {
    return {
      required: false,
      purificationRate: 0,
      formula: "gross_distribution_amount * non_compliant_income_to_revenue",
      notes: "No purification is indicated because non-compliant income is zero."
    };
  }

  return {
    required: true,
    purificationRate: nonCompliantIncomeToRevenue,
    formula: "gross_distribution_amount * non_compliant_income_to_revenue",
    notes:
      "Estimated purification is calculated by applying the non-compliant income ratio to gross distributions."
  };
}

export function validatePurificationEstimateInput(
  input: unknown
): PurificationEstimateValidationResult {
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

  const shareCount = input.shareCount;
  const currency = input.currency;
  const distributions = input.distributions;

  if (!isFinitePositiveNumber(shareCount)) {
    addIssue(issues, "shareCount", "shareCount must be a positive number.");
  }

  if (!isNonEmptyString(currency)) {
    addIssue(issues, "currency", "currency is required.");
  }

  if (!Array.isArray(distributions) || distributions.length === 0) {
    addIssue(
      issues,
      "distributions",
      "distributions must be a non-empty array."
    );
  }

  const normalizedDistributions: PurificationEstimateDistributionInput[] = [];

  if (Array.isArray(distributions)) {
    distributions.forEach((entry, index) => {
      if (!isRecord(entry)) {
        addIssue(
          issues,
          `distributions[${index}]`,
          "Each distribution entry must be an object."
        );
        return;
      }

      const reference = entry.reference;
      const grossAmountPerShare = entry.grossAmountPerShare;

      if (!isNonEmptyString(reference)) {
        addIssue(
          issues,
          `distributions[${index}].reference`,
          "reference is required."
        );
      }

      if (!isFiniteNonNegativeNumber(grossAmountPerShare)) {
        addIssue(
          issues,
          `distributions[${index}].grossAmountPerShare`,
          "grossAmountPerShare must be a non-negative number."
        );
      }

      if (
        isNonEmptyString(reference) &&
        isFiniteNonNegativeNumber(grossAmountPerShare)
      ) {
        normalizedDistributions.push({
          reference: reference.trim(),
          grossAmountPerShare
        });
      }
    });
  }

  if (issues.length > 0) {
    return {
      ok: false,
      issues
    };
  }

  return {
    ok: true,
    data: {
      shareCount,
      currency: currency.trim().toUpperCase(),
      distributions: normalizedDistributions
    }
  };
}

export function estimatePurification(
  runId: string,
  screeningResult: ScreeningResult,
  input: PurificationEstimateInput
): PurificationEstimateResult {
  const purificationRate = screeningResult.purificationGuidance.purificationRate;
  const breakdown = input.distributions.map((distribution) => {
    const grossDistributionTotal = distribution.grossAmountPerShare * input.shareCount;
    const estimatedPurificationPerShare =
      distribution.grossAmountPerShare * purificationRate;
    const estimatedPurificationTotal =
      estimatedPurificationPerShare * input.shareCount;

    return {
      reference: distribution.reference,
      grossAmountPerShare: distribution.grossAmountPerShare,
      grossDistributionTotal,
      estimatedPurificationPerShare,
      estimatedPurificationTotal
    };
  });
  const estimatedGrossDistributionTotal = breakdown.reduce(
    (total, distribution) => total + distribution.grossDistributionTotal,
    0
  );
  const estimatedPurificationTotal = breakdown.reduce(
    (total, distribution) => total + distribution.estimatedPurificationTotal,
    0
  );

  return {
    runId,
    symbol: screeningResult.symbol,
    companyName: screeningResult.companyName,
    asOfDate: screeningResult.asOfDate,
    currency: input.currency,
    shareCount: input.shareCount,
    purificationRequired: screeningResult.purificationGuidance.required,
    purificationRate,
    estimatedGrossDistributionTotal,
    estimatedPurificationTotal,
    breakdown
  };
}
