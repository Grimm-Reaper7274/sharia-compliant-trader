import type { SecurityScreeningInput } from "./screener.ts";
import type {
  IssuerSnapshotImportInput
} from "./issuerSnapshotImport.ts";

export interface ImportedIssuerSnapshotRecord {
  id: string;
  createdAt: string;
  provider: string;
  providerSnapshotId?: string;
  notes?: string;
  input: IssuerSnapshotImportInput;
  derivedScreeningInput: SecurityScreeningInput;
  screeningRunId: string;
}

export interface ImportedIssuerSnapshotListOptions {
  symbol?: string;
  provider?: string;
  limit?: number;
}

export interface ImportedIssuerSnapshotRepository {
  saveSnapshot(
    input: IssuerSnapshotImportInput,
    derivedScreeningInput: SecurityScreeningInput,
    screeningRunId: string
  ): Promise<ImportedIssuerSnapshotRecord>;
  listSnapshots(
    options?: ImportedIssuerSnapshotListOptions
  ): Promise<ImportedIssuerSnapshotRecord[]>;
}
