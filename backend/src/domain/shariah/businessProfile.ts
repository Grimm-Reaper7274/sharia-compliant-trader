import {
  PROHIBITED_ACTIVITY_CATEGORIES,
  type ProhibitedActivityCategoryId
} from "./ruleset.ts";
import type { ValidationIssue } from "./screener.ts";

export type SectorClassificationScheme = "gics" | "naics" | "icb" | "internal";

export interface IssuerSectorClassification {
  scheme: SectorClassificationScheme;
  code: string;
  label: string;
  isPrimary?: boolean;
}

export interface IssuerRevenueSegment {
  name: string;
  businessActivity: string;
  revenueShare: number;
  prohibitedCategory?: ProhibitedActivityCategoryId;
  notes?: string;
}

export interface DerivedProhibitedBusinessActivityExposure {
  category: ProhibitedActivityCategoryId;
  revenueShare: number;
  notes: string;
}

const ALLOWED_SCHEMES = new Set<SectorClassificationScheme>([
  "gics",
  "naics",
  "icb",
  "internal"
]);
const ALLOWED_PROHIBITED_CATEGORIES = new Set<ProhibitedActivityCategoryId>(
  PROHIBITED_ACTIVITY_CATEGORIES.map((category) => category.id)
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteRatio(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function addIssue(issues: ValidationIssue[], field: string, message: string) {
  issues.push({ field, message });
}

export function validateSectorClassifications(
  rawValue: unknown,
  issues: ValidationIssue[],
  fieldName = "sectorClassifications"
): IssuerSectorClassification[] | undefined | null {
  if (rawValue === undefined) {
    return undefined;
  }

  if (!Array.isArray(rawValue) || rawValue.length === 0) {
    addIssue(issues, fieldName, `${fieldName} must be a non-empty array when provided.`);
    return null;
  }

  const classifications: IssuerSectorClassification[] = [];
  let primaryCount = 0;

  rawValue.forEach((entry, index) => {
    if (!isRecord(entry)) {
      addIssue(
        issues,
        `${fieldName}[${index}]`,
        "Each sector classification entry must be an object."
      );
      return;
    }

    const { scheme, code, label, isPrimary } = entry;

    if (
      typeof scheme !== "string" ||
      !ALLOWED_SCHEMES.has(scheme as SectorClassificationScheme)
    ) {
      addIssue(
        issues,
        `${fieldName}[${index}].scheme`,
        "scheme must be a supported classification scheme."
      );
    }

    if (!isNonEmptyString(code)) {
      addIssue(issues, `${fieldName}[${index}].code`, "code is required.");
    }

    if (!isNonEmptyString(label)) {
      addIssue(issues, `${fieldName}[${index}].label`, "label is required.");
    }

    if (isPrimary !== undefined && typeof isPrimary !== "boolean") {
      addIssue(
        issues,
        `${fieldName}[${index}].isPrimary`,
        "isPrimary must be a boolean when provided."
      );
    }

    if (
      typeof scheme === "string" &&
      ALLOWED_SCHEMES.has(scheme as SectorClassificationScheme) &&
      isNonEmptyString(code) &&
      isNonEmptyString(label) &&
      (isPrimary === undefined || typeof isPrimary === "boolean")
    ) {
      if (isPrimary === true) {
        primaryCount += 1;
      }

      classifications.push({
        scheme: scheme as SectorClassificationScheme,
        code: code.trim(),
        label: label.trim(),
        isPrimary
      });
    }
  });

  if (primaryCount > 1) {
    addIssue(issues, fieldName, "Only one sector classification can be marked as primary.");
  }

  return issues.length > 0 ? null : classifications;
}

export function validateRevenueSegments(
  rawValue: unknown,
  issues: ValidationIssue[],
  fieldName = "revenueSegments"
): IssuerRevenueSegment[] | undefined | null {
  if (rawValue === undefined) {
    return undefined;
  }

  if (!Array.isArray(rawValue) || rawValue.length === 0) {
    addIssue(issues, fieldName, `${fieldName} must be a non-empty array when provided.`);
    return null;
  }

  const segments: IssuerRevenueSegment[] = [];
  let totalRevenueShare = 0;

  rawValue.forEach((entry, index) => {
    if (!isRecord(entry)) {
      addIssue(
        issues,
        `${fieldName}[${index}]`,
        "Each revenue segment entry must be an object."
      );
      return;
    }

    const { name, businessActivity, revenueShare, prohibitedCategory, notes } = entry;

    if (!isNonEmptyString(name)) {
      addIssue(issues, `${fieldName}[${index}].name`, "name is required.");
    }

    if (!isNonEmptyString(businessActivity)) {
      addIssue(
        issues,
        `${fieldName}[${index}].businessActivity`,
        "businessActivity is required."
      );
    }

    if (!isFiniteRatio(revenueShare)) {
      addIssue(
        issues,
        `${fieldName}[${index}].revenueShare`,
        "revenueShare must be a ratio between 0 and 1."
      );
    }

    if (
      prohibitedCategory !== undefined &&
      (typeof prohibitedCategory !== "string" ||
        !ALLOWED_PROHIBITED_CATEGORIES.has(
          prohibitedCategory as ProhibitedActivityCategoryId
        ))
    ) {
      addIssue(
        issues,
        `${fieldName}[${index}].prohibitedCategory`,
        "prohibitedCategory must be a supported prohibited activity identifier."
      );
    }

    if (notes !== undefined && !isNonEmptyString(notes)) {
      addIssue(
        issues,
        `${fieldName}[${index}].notes`,
        "notes must be a non-empty string when provided."
      );
    }

    if (
      isNonEmptyString(name) &&
      isNonEmptyString(businessActivity) &&
      isFiniteRatio(revenueShare) &&
      (prohibitedCategory === undefined ||
        (typeof prohibitedCategory === "string" &&
          ALLOWED_PROHIBITED_CATEGORIES.has(
            prohibitedCategory as ProhibitedActivityCategoryId
          ))) &&
      (notes === undefined || isNonEmptyString(notes))
    ) {
      totalRevenueShare += revenueShare;
      segments.push({
        name: name.trim(),
        businessActivity: businessActivity.trim(),
        revenueShare,
        prohibitedCategory:
          typeof prohibitedCategory === "string"
            ? (prohibitedCategory as ProhibitedActivityCategoryId)
            : undefined,
        notes: typeof notes === "string" ? notes.trim() : undefined
      });
    }
  });

  if (totalRevenueShare > 1) {
    addIssue(
      issues,
      fieldName,
      "Combined revenueShare across revenueSegments cannot exceed 1."
    );
  }

  return issues.length > 0 ? null : segments;
}

export function buildDerivedProhibitedBusinessActivities(
  revenueSegments: IssuerRevenueSegment[]
): DerivedProhibitedBusinessActivityExposure[] {
  const revenueByCategory = new Map<ProhibitedActivityCategoryId, number>();

  for (const segment of revenueSegments) {
    if (!segment.prohibitedCategory) {
      continue;
    }

    const current = revenueByCategory.get(segment.prohibitedCategory) ?? 0;
    revenueByCategory.set(
      segment.prohibitedCategory,
      current + segment.revenueShare
    );
  }

  return [...revenueByCategory.entries()].map(([category, revenueShare]) => ({
    category,
    revenueShare,
    notes: "Derived from revenue segment classifications."
  }));
}

export function validateProhibitedActivityConsistency(
  issues: ValidationIssue[],
  prohibitedBusinessActivities: Array<{
    category: ProhibitedActivityCategoryId;
    revenueShare: number;
  }>,
  revenueSegments: IssuerRevenueSegment[]
) {
  const tolerance = 0.000001;
  const prohibitedByCategory = new Map<ProhibitedActivityCategoryId, number>();

  for (const activity of prohibitedBusinessActivities) {
    prohibitedByCategory.set(activity.category, activity.revenueShare);
  }

  for (const derived of buildDerivedProhibitedBusinessActivities(revenueSegments)) {
    const explicitShare = prohibitedByCategory.get(derived.category) ?? 0;

    if (Math.abs(explicitShare - derived.revenueShare) > tolerance) {
      addIssue(
        issues,
        "prohibitedBusinessActivities",
        "prohibitedBusinessActivities must match the prohibited totals implied by revenueSegments when revenueSegments are provided."
      );
      return;
    }

    prohibitedByCategory.delete(derived.category);
  }

  if (prohibitedByCategory.size > 0) {
    addIssue(
      issues,
      "prohibitedBusinessActivities",
      "prohibitedBusinessActivities must match the prohibited totals implied by revenueSegments when revenueSegments are provided."
    );
  }
}
