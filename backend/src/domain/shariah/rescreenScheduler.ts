import type { QueueDueRescreenJobsResult, RescreenJobService } from "./rescreenJobService.ts";

export interface RescreenSchedulerState {
  enabled: boolean;
  started: boolean;
  isRunning: boolean;
  intervalMs: number;
  runOnStart: boolean;
  totalRuns: number;
  totalSuccessfulRuns: number;
  totalFailedRuns: number;
  totalSkippedRuns: number;
  lastStartedAt?: string;
  lastFinishedAt?: string;
  lastSuccessAt?: string;
  lastErrorAt?: string;
  lastErrorMessage?: string;
  lastResult?: QueueDueRescreenJobsResult;
}

interface RescreenSchedulerDependencies {
  rescreenJobService: RescreenJobService;
  enabled: boolean;
  intervalMs: number;
  runOnStart?: boolean;
  now?: () => Date;
  scheduleInterval?: (
    callback: () => void,
    intervalMs: number
  ) => ReturnType<typeof setInterval>;
  clearScheduledInterval?: (handle: ReturnType<typeof setInterval>) => void;
  logger?: Pick<Console, "error" | "info">;
}

export class RescreenScheduler {
  #rescreenJobService: RescreenJobService;
  #state: RescreenSchedulerState;
  #now: () => Date;
  #scheduleInterval: (
    callback: () => void,
    intervalMs: number
  ) => ReturnType<typeof setInterval>;
  #clearScheduledInterval: (handle: ReturnType<typeof setInterval>) => void;
  #logger: Pick<Console, "error" | "info">;
  #intervalHandle?: ReturnType<typeof setInterval>;

  constructor(dependencies: RescreenSchedulerDependencies) {
    this.#rescreenJobService = dependencies.rescreenJobService;
    this.#now = dependencies.now ?? (() => new Date());
    this.#scheduleInterval = dependencies.scheduleInterval ?? setInterval;
    this.#clearScheduledInterval = dependencies.clearScheduledInterval ?? clearInterval;
    this.#logger = dependencies.logger ?? console;
    this.#state = {
      enabled: dependencies.enabled,
      started: false,
      isRunning: false,
      intervalMs: dependencies.intervalMs,
      runOnStart: dependencies.runOnStart ?? true,
      totalRuns: 0,
      totalSuccessfulRuns: 0,
      totalFailedRuns: 0,
      totalSkippedRuns: 0
    };
  }

  start() {
    if (!this.#state.enabled || this.#state.started) {
      return;
    }

    this.#state.started = true;
    this.#intervalHandle = this.#scheduleInterval(() => {
      void this.triggerNow();
    }, this.#state.intervalMs);

    if (this.#state.runOnStart) {
      void this.triggerNow();
    }

    this.#logger.info(
      `Rescreen scheduler started with ${this.#state.intervalMs}ms interval.`
    );
  }

  stop() {
    if (this.#intervalHandle) {
      this.#clearScheduledInterval(this.#intervalHandle);
      this.#intervalHandle = undefined;
    }

    this.#state.started = false;
  }

  getState(): RescreenSchedulerState {
    return {
      ...this.#state,
      lastResult: this.#state.lastResult
        ? {
            ...this.#state.lastResult,
            createdJobs: this.#state.lastResult.createdJobs.map((job) => ({ ...job })),
            existingJobs: this.#state.lastResult.existingJobs.map((job) => ({ ...job }))
          }
        : undefined
    };
  }

  async triggerNow(): Promise<QueueDueRescreenJobsResult | null> {
    if (!this.#state.enabled) {
      return null;
    }

    if (this.#state.isRunning) {
      this.#state.totalSkippedRuns += 1;
      return null;
    }

    this.#state.isRunning = true;
    this.#state.totalRuns += 1;
    this.#state.lastStartedAt = this.#now().toISOString();

    try {
      const result = await this.#rescreenJobService.queueDueRuns();
      const finishedAt = this.#now().toISOString();
      this.#state.lastFinishedAt = finishedAt;
      this.#state.lastSuccessAt = finishedAt;
      this.#state.lastResult = result;
      this.#state.totalSuccessfulRuns += 1;
      this.#state.lastErrorAt = undefined;
      this.#state.lastErrorMessage = undefined;

      return result;
    } catch (error) {
      const finishedAt = this.#now().toISOString();
      const message = error instanceof Error ? error.message : "Unknown scheduler error.";
      this.#state.lastFinishedAt = finishedAt;
      this.#state.lastErrorAt = finishedAt;
      this.#state.lastErrorMessage = message;
      this.#state.totalFailedRuns += 1;
      this.#logger.error("Rescreen scheduler run failed", error);
      return null;
    } finally {
      this.#state.isRunning = false;
    }
  }
}
