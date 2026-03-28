import type { ScreeningRunRecord, ScreeningRunRepository } from "./repository.ts";
import type {
  RescreenJobRecord,
  RescreenJobRepository
} from "./rescreenJob.ts";
import {
  screenSecurity,
  type SecurityScreeningInput,
  type ValidationIssue
} from "./screener.ts";

export interface QueueDueRescreenJobsResult {
  scannedRuns: number;
  createdJobs: RescreenJobRecord[];
  existingJobs: RescreenJobRecord[];
}

export type ExecuteRescreenJobResult =
  | {
      ok: true;
      job: RescreenJobRecord;
      run: ScreeningRunRecord;
    }
  | {
      ok: false;
      error: "not_found";
      message: string;
    }
  | {
      ok: false;
      error: "not_actionable";
      message: string;
    }
  | {
      ok: false;
      error: "invalid_input";
      message: string;
      issues: ValidationIssue[];
    };

export class RescreenJobService {
  #screeningRunRepository: ScreeningRunRepository;
  #rescreenJobRepository: RescreenJobRepository;

  constructor(dependencies: {
    screeningRunRepository: ScreeningRunRepository;
    rescreenJobRepository: RescreenJobRepository;
  }) {
    this.#screeningRunRepository = dependencies.screeningRunRepository;
    this.#rescreenJobRepository = dependencies.rescreenJobRepository;
  }

  async listJobs(options?: {
    symbol?: string;
    status?: "awaiting_input" | "completed";
    limit?: number;
  }) {
    return this.#rescreenJobRepository.listJobs(options);
  }

  async queueDueRuns(): Promise<QueueDueRescreenJobsResult> {
    const dueRuns = await this.#screeningRunRepository.listRuns({
      reviewStatus: "current",
      reviewState: "due"
    });
    const createdJobs: RescreenJobRecord[] = [];
    const existingJobs: RescreenJobRecord[] = [];

    for (const run of dueRuns) {
      const existingJob = await this.#rescreenJobRepository.findAwaitingJobForSourceRun(
        run.id
      );

      if (existingJob) {
        existingJobs.push(existingJob);
        continue;
      }

      const createdJob = await this.#rescreenJobRepository.createJob({
        symbol: run.input.symbol,
        trigger: "scheduled_review_due",
        sourceRunId: run.id,
        sourceRunAsOfDate: run.input.asOfDate,
        sourceNextReviewDate: run.review.nextReviewDate
      });
      createdJobs.push(createdJob);
    }

    return {
      scannedRuns: dueRuns.length,
      createdJobs,
      existingJobs
    };
  }

  async executeJob(
    jobId: string,
    input: SecurityScreeningInput
  ): Promise<ExecuteRescreenJobResult> {
    const job = await this.#rescreenJobRepository.getJob(jobId);

    if (!job) {
      return {
        ok: false,
        error: "not_found",
        message: "No rescreen job matched the requested route."
      };
    }

    if (job.status !== "awaiting_input") {
      return {
        ok: false,
        error: "not_actionable",
        message: "The rescreen job is no longer awaiting execution."
      };
    }

    const latestRun = await this.#screeningRunRepository.getLatestRun(job.symbol);

    if (!latestRun || latestRun.id !== job.sourceRunId) {
      return {
        ok: false,
        error: "not_actionable",
        message: "The source screening run is no longer current for this symbol."
      };
    }

    const issues = validateExecutionInput(job, input);

    if (issues.length > 0) {
      return {
        ok: false,
        error: "invalid_input",
        message: "Execution input failed validation.",
        issues
      };
    }

    const result = screenSecurity(input);
    const run = await this.#screeningRunRepository.saveRun(input, result);
    const completedJob = await this.#rescreenJobRepository.completeJob(jobId, {
      completedRunId: run.id,
      completedRunAsOfDate: run.input.asOfDate
    });

    if (!completedJob) {
      throw new Error(`Rescreen job ${jobId} disappeared during completion.`);
    }

    return {
      ok: true,
      job: completedJob,
      run
    };
  }
}

function validateExecutionInput(
  job: RescreenJobRecord,
  input: SecurityScreeningInput
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (input.symbol !== job.symbol) {
    issues.push({
      field: "symbol",
      message: `symbol must match the rescreen job symbol (${job.symbol}).`
    });
  }

  if (Date.parse(input.asOfDate) <= Date.parse(job.sourceRunAsOfDate)) {
    issues.push({
      field: "asOfDate",
      message: `asOfDate must be later than the source run asOfDate (${job.sourceRunAsOfDate}).`
    });
  }

  return issues;
}
