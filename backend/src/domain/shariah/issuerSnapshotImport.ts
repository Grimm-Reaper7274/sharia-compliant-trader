import type {
  IssuerRevenueSegment,
  IssuerSectorClassification
} from "./businessProfile.ts";
import {
  buildDerivedProhibitedBusinessActivities,
  validateRevenueSegments,
  validateSectorClassifications
} from "./businessProfile.ts";
import type {
  ImportedIssuerSnapshotRecord,
  ImportedIssuerSnapshotRepository
} from "./issuerSnapshotRepository.ts";
import type {
  ScreeningRunRecord,
  ScreeningRunRepository
} from "./repository.ts";
import {
  screenSecurity,
  validateSecurityScreeningInput,
  type IssuerFinancials,
  type ScreeningDataSource,
  type SecurityScreeningInput,
  type ValidationIssue
} from "./screener.ts";

export interface IssuerSnapshotImportInput {
  provider: string;
  providerSnapshotId?: string;
  symbol: string;
  companyName: string;
  asOfDate: string;
  primaryBusinessActivity: string;
  dataSources: ScreeningDataSource[];
  sectorClassifications: IssuerSectorClassification[];
  revenueSegments: IssuerRevenueSegment[];
  financials: IssuerFinancials;
  notes?: string;
}

export type IssuerSnapshotImportValidationResult =
  | {
      ok: true;
      data: {
        input: IssuerSnapshotImportInput;
        derivedScreeningInput: SecurityScreeningInput;
      };
    }
  | {
      ok: false;
      issues: ValidationIssue[];
    };

export class IssuerSnapshotImportService {
  #screeningRunRepository: ScreeningRunRepository;
  #snapshotRepository: ImportedIssuerSnapshotRepository;

  constructor(dependencies: {
    screeningRunRepository: ScreeningRunRepository;
    snapshotRepository: ImportedIssuerSnapshotRepository;
  }) {
    this.#screeningRunRepository = dependencies.screeningRunRepository;
    this.#snapshotRepository = dependencies.snapshotRepository;
  }

  async importSnapshot(input: {
    input: IssuerSnapshotImportInput;
    derivedScreeningInput: SecurityScreeningInput;
  }): Promise<{
    snapshot: ImportedIssuerSnapshotRecord;
    run: ScreeningRunRecord;
  }> {
    const result = screenSecurity(input.derivedScreeningInput);
    const run = await this.#screeningRunRepository.saveRun(
      input.derivedScreeningInput,
      result
    );
    const snapshot = await this.#snapshotRepository.saveSnapshot(
      input.input,
      input.derivedScreeningInput,
      run.id
    );

    return {
      snapshot,
      run
    };
  }

  async listSnapshots(options?: {
    symbol?: string;
    provider?: string;
    limit?: number;
  }) {
    return this.#snapshotRepository.listSnapshots(options);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function addIssue(issues: ValidationIssue[], field: string, message: string) {
  issues.push({ field, message });
}

export function validateIssuerSnapshotImportInput(
  input: unknown
): IssuerSnapshotImportValidationResult {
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

  const provider = input.provider;
  const providerSnapshotId = input.providerSnapshotId;
  const notes = input.notes;

  if (!isNonEmptyString(provider)) {
    addIssue(issues, "provider", "provider is required.");
  }

  if (providerSnapshotId !== undefined && !isNonEmptyString(providerSnapshotId)) {
    addIssue(
      issues,
      "providerSnapshotId",
      "providerSnapshotId must be a non-empty string when provided."
    );
  }

  if (notes !== undefined && !isNonEmptyString(notes)) {
    addIssue(issues, "notes", "notes must be a non-empty string when provided.");
  }

  const sectorClassifications = validateSectorClassifications(
    input.sectorClassifications,
    issues
  );
  const revenueSegments = validateRevenueSegments(input.revenueSegments, issues);

  if (sectorClassifications === undefined) {
    addIssue(
      issues,
      "sectorClassifications",
      "sectorClassifications is required for imported issuer snapshots."
    );
  }

  if (revenueSegments === undefined) {
    addIssue(
      issues,
      "revenueSegments",
      "revenueSegments is required for imported issuer snapshots."
    );
  }

  if (
    issues.length > 0 ||
    !sectorClassifications ||
    !revenueSegments ||
    !isNonEmptyString(provider)
  ) {
    return {
      ok: false,
      issues
    };
  }

  const screeningCandidate = {
    symbol: input.symbol,
    companyName: input.companyName,
    asOfDate: input.asOfDate,
    primaryBusinessActivity: input.primaryBusinessActivity,
    dataSources: input.dataSources,
    sectorClassifications,
    revenueSegments,
    prohibitedBusinessActivities:
      buildDerivedProhibitedBusinessActivities(revenueSegments),
    financials: input.financials
  };
  const screeningValidation = validateSecurityScreeningInput(screeningCandidate);

  if (!screeningValidation.ok) {
    return {
      ok: false,
      issues: screeningValidation.issues
    };
  }

  return {
    ok: true,
    data: {
      input: {
        provider: provider.trim(),
        providerSnapshotId:
          typeof providerSnapshotId === "string"
            ? providerSnapshotId.trim()
            : undefined,
        symbol: screeningValidation.data.symbol,
        companyName: screeningValidation.data.companyName,
        asOfDate: screeningValidation.data.asOfDate,
        primaryBusinessActivity: screeningValidation.data.primaryBusinessActivity,
        dataSources: screeningValidation.data.dataSources,
        sectorClassifications,
        revenueSegments,
        financials: screeningValidation.data.financials,
        notes: typeof notes === "string" ? notes.trim() : undefined
      },
      derivedScreeningInput: screeningValidation.data
    }
  };
}
