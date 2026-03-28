import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildScreeningReviewMetadata } from "../../domain/shariah/reviewSchedule.ts";
import type {
  ScreeningRunComparison,
  ScreeningRunDecision,
  ScreeningRunDecisionHistoryEntry,
  ScreeningRunDecisionInput,
  ScreeningRunListOptions,
  ScreeningRunRecord,
  ScreeningRunRepository
} from "../../domain/shariah/repository.ts";
import type {
  ScreeningCheckCode,
  ScreeningResult,
  SecurityScreeningInput
} from "../../domain/shariah/screener.ts";

interface ScreeningRunStoreFile {
  runs: ScreeningRunRecord[];
}

interface FileScreeningRunRepositoryOptions {
  now?: () => Date;
}

export class FileScreeningRunRepository implements ScreeningRunRepository {
  #storeFile: string;
  #pendingOperation: Promise<void>;
  #now: () => Date;

  constructor(
    storeFile: string,
    options: FileScreeningRunRepositoryOptions = {}
  ) {
    this.#storeFile = storeFile;
    this.#pendingOperation = Promise.resolve();
    this.#now = options.now ?? (() => new Date());
  }

  async saveRun(
    input: SecurityScreeningInput,
    result: ScreeningResult
  ): Promise<ScreeningRunRecord> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const previousCurrentRun = store.runs.find(
        (run) => run.input.symbol === input.symbol && run.reviewStatus === "current"
      );
      const createdAt = this.#now().toISOString();
      const run: ScreeningRunRecord = {
        id: randomUUID(),
        createdAt,
        input,
        result,
        review: buildScreeningReviewMetadata(input.asOfDate, this.#now()),
        reviewDecision: {
          status: "pending"
        },
        reviewDecisionHistory: [],
        reviewStatus: "current",
        comparisonToPrevious: previousCurrentRun
          ? buildRunComparison(previousCurrentRun, result)
          : undefined
      };

      if (previousCurrentRun) {
        previousCurrentRun.reviewStatus = "superseded";
        previousCurrentRun.supersededByRunId = run.id;
      }

      store.runs.unshift(run);
      await this.#writeStore(store);

      return run;
    });
  }

  async listRuns(
    options: ScreeningRunListOptions = {}
  ): Promise<ScreeningRunRecord[]> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const filteredRuns = this.#filterRuns(store.runs, options);

      return filteredRuns.map((run) => ({ ...run }));
    });
  }

  async getLatestRun(symbol?: string): Promise<ScreeningRunRecord | null> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const [latestRun] = this.#filterRuns(store.runs, {
        symbol,
        limit: 1
      });

      return latestRun ? { ...latestRun } : null;
    });
  }

  async getRunById(runId: string): Promise<ScreeningRunRecord | null> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const run = store.runs.find((candidate) => candidate.id === runId);

      return run ? { ...run } : null;
    });
  }

  async updateReviewDecision(
    runId: string,
    input: ScreeningRunDecisionInput
  ): Promise<ScreeningRunRecord | null> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const run = store.runs.find((candidate) => candidate.id === runId);

      if (!run) {
        return null;
      }

      const reviewedAt = this.#now().toISOString();
      run.reviewDecision = {
        status: input.status,
        reviewerRole: input.reviewerRole,
        reviewerName: input.reviewerName,
        reviewedAt,
        notes: input.notes
      };
      run.reviewDecisionHistory = [
        ...normalizeReviewDecisionHistory(run.reviewDecisionHistory),
        {
          status: input.status,
          reviewerRole: input.reviewerRole,
          reviewerName: input.reviewerName,
          reviewedAt,
          notes: input.notes
        }
      ];

      await this.#writeStore(store);

      return { ...run };
    });
  }

  async #withLock<T>(operation: () => Promise<T>): Promise<T> {
    const runOperation = this.#pendingOperation.then(operation, operation);
    this.#pendingOperation = runOperation.then(
      () => undefined,
      () => undefined
    );

    return runOperation;
  }

  async #readStore(): Promise<ScreeningRunStoreFile> {
    try {
      const rawStore = await readFile(this.#storeFile, "utf-8");
      const parsedStore = JSON.parse(rawStore) as Partial<ScreeningRunStoreFile>;

      if (!Array.isArray(parsedStore.runs)) {
        throw new Error("Invalid screening run store format.");
      }

      return {
        runs: normalizeRuns(parsedStore.runs, this.#now())
      };
    } catch (error) {
      if (isMissingFileError(error)) {
        return {
          runs: []
        };
      }

      throw error;
    }
  }

  async #writeStore(store: ScreeningRunStoreFile): Promise<void> {
    await mkdir(path.dirname(this.#storeFile), { recursive: true });
    await writeFile(this.#storeFile, JSON.stringify(store, null, 2));
  }

  #filterRuns(
    runs: ScreeningRunRecord[],
    options: ScreeningRunListOptions
  ): ScreeningRunRecord[] {
    const symbol = options.symbol?.trim().toUpperCase();
    const symbolFilteredRuns = symbol
      ? runs.filter((run) => run.input.symbol === symbol)
      : runs;
    const reviewStatus = options.reviewStatus;
    const reviewStatusFilteredRuns = reviewStatus
      ? symbolFilteredRuns.filter((run) => run.reviewStatus === reviewStatus)
      : symbolFilteredRuns;
    const reviewState = options.reviewState;
    const reviewStateFilteredRuns = reviewState
      ? reviewStatusFilteredRuns.filter((run) => run.review.reviewState === reviewState)
      : reviewStatusFilteredRuns;
    const decisionStatus = options.decisionStatus;
    const filteredRuns = decisionStatus
      ? reviewStateFilteredRuns.filter(
          (run) => run.reviewDecision.status === decisionStatus
        )
      : reviewStateFilteredRuns;

    if (options.limit === undefined) {
      return filteredRuns;
    }

    return filteredRuns.slice(0, options.limit);
  }
}

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function normalizeRuns(rawRuns: ScreeningRunRecord[], now: Date): ScreeningRunRecord[] {
  const currentBySymbol = new Set<string>();

  return rawRuns.map((rawRun) => {
    const symbol = rawRun.input.symbol;
    const inferredReviewStatus = currentBySymbol.has(symbol)
      ? "superseded"
      : "current";
    const reviewStatus =
      rawRun.reviewStatus === "current" || rawRun.reviewStatus === "superseded"
        ? rawRun.reviewStatus
        : inferredReviewStatus;

    if (reviewStatus === "current") {
      currentBySymbol.add(symbol);
    }

      return {
        ...rawRun,
        review: buildScreeningReviewMetadata(rawRun.input.asOfDate, now),
        reviewDecision: normalizeReviewDecision(rawRun.reviewDecision),
        reviewDecisionHistory: normalizeReviewDecisionHistory(
          rawRun.reviewDecisionHistory
        ),
        reviewStatus
      };
    });
}

function buildRunComparison(
  previousRun: ScreeningRunRecord,
  nextResult: ScreeningResult
): ScreeningRunComparison {
  const previousFailedChecks = new Set(
    previousRun.result.failedChecks.map((check) => check.code)
  );
  const nextFailedChecks = new Set(
    nextResult.failedChecks.map((check) => check.code)
  );

  return {
    previousRunId: previousRun.id,
    complianceChanged: previousRun.result.compliant !== nextResult.compliant,
    newlyFailedChecks: difference(nextFailedChecks, previousFailedChecks),
    resolvedFailedChecks: difference(previousFailedChecks, nextFailedChecks)
  };
}

function difference(
  left: Set<ScreeningCheckCode>,
  right: Set<ScreeningCheckCode>
): ScreeningCheckCode[] {
  return [...left].filter((value) => !right.has(value));
}

function normalizeReviewDecision(
  rawDecision: ScreeningRunDecision | undefined
): ScreeningRunDecision {
  if (
    rawDecision &&
    (rawDecision.status === "pending" ||
      rawDecision.status === "approved" ||
      rawDecision.status === "rejected")
  ) {
    return rawDecision;
  }

  return {
    status: "pending"
  };
}

function normalizeReviewDecisionHistory(
  rawHistory: ScreeningRunDecisionHistoryEntry[] | undefined
): ScreeningRunDecisionHistoryEntry[] {
  if (!Array.isArray(rawHistory)) {
    return [];
  }

  return rawHistory.filter((entry) => {
    return (
      (entry.status === "approved" || entry.status === "rejected") &&
      (entry.reviewerRole === "analyst" || entry.reviewerRole === "scholar") &&
      typeof entry.reviewerName === "string" &&
      entry.reviewerName.trim().length > 0 &&
      typeof entry.reviewedAt === "string"
    );
  });
}
