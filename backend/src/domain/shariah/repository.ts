import type {
  ScreeningCheckCode,
  ScreeningResult,
  SecurityScreeningInput
} from "./screener.ts";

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

export interface ScreeningRunDecisionHistoryEntry {
  status: "approved" | "rejected";
  reviewerRole: ScreeningRunReviewerRole;
  reviewerName: string;
  reviewedAt: string;
  notes?: string;
}

export interface ScreeningRunDecisionInput {
  status: "approved" | "rejected";
  reviewerRole: ScreeningRunReviewerRole;
  reviewerName: string;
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

export interface ScreeningRunListOptions {
  symbol?: string;
  limit?: number;
  reviewStatus?: ScreeningRunReviewStatus;
  reviewState?: ScreeningRunReviewState;
  decisionStatus?: ScreeningRunDecisionStatus;
}

export interface ScreeningRunRepository {
  saveRun(
    input: SecurityScreeningInput,
    result: ScreeningResult
  ): Promise<ScreeningRunRecord>;
  listRuns(options?: ScreeningRunListOptions): Promise<ScreeningRunRecord[]>;
  getRunById(runId: string): Promise<ScreeningRunRecord | null>;
  getLatestRun(symbol?: string): Promise<ScreeningRunRecord | null>;
  updateReviewDecision(
    runId: string,
    input: ScreeningRunDecisionInput
  ): Promise<ScreeningRunRecord | null>;
}
