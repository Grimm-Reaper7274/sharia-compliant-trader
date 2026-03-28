import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  CompleteRescreenJobInput,
  CreateRescreenJobInput,
  RescreenJobListOptions,
  RescreenJobRecord,
  RescreenJobRepository
} from "../../domain/shariah/rescreenJob.ts";

interface RescreenJobStoreFile {
  jobs: RescreenJobRecord[];
}

interface FileRescreenJobRepositoryOptions {
  now?: () => Date;
}

export class FileRescreenJobRepository implements RescreenJobRepository {
  #storeFile: string;
  #pendingOperation: Promise<void>;
  #now: () => Date;

  constructor(
    storeFile: string,
    options: FileRescreenJobRepositoryOptions = {}
  ) {
    this.#storeFile = storeFile;
    this.#pendingOperation = Promise.resolve();
    this.#now = options.now ?? (() => new Date());
  }

  async listJobs(
    options: RescreenJobListOptions = {}
  ): Promise<RescreenJobRecord[]> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const filteredJobs = this.#filterJobs(store.jobs, options);

      return filteredJobs.map((job) => ({ ...job }));
    });
  }

  async getJob(jobId: string): Promise<RescreenJobRecord | null> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const job = store.jobs.find((candidate) => candidate.id === jobId);

      return job ? { ...job } : null;
    });
  }

  async findAwaitingJobForSourceRun(
    sourceRunId: string
  ): Promise<RescreenJobRecord | null> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const job = store.jobs.find(
        (candidate) =>
          candidate.sourceRunId === sourceRunId &&
          candidate.status === "awaiting_input"
      );

      return job ? { ...job } : null;
    });
  }

  async createJob(input: CreateRescreenJobInput): Promise<RescreenJobRecord> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const timestamp = this.#now().toISOString();
      const job: RescreenJobRecord = {
        id: randomUUID(),
        createdAt: timestamp,
        updatedAt: timestamp,
        symbol: input.symbol,
        status: "awaiting_input",
        trigger: input.trigger,
        sourceRunId: input.sourceRunId,
        sourceRunAsOfDate: input.sourceRunAsOfDate,
        sourceNextReviewDate: input.sourceNextReviewDate
      };

      store.jobs.unshift(job);
      await this.#writeStore(store);

      return { ...job };
    });
  }

  async completeJob(
    jobId: string,
    input: CompleteRescreenJobInput
  ): Promise<RescreenJobRecord | null> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const job = store.jobs.find((candidate) => candidate.id === jobId);

      if (!job) {
        return null;
      }

      const timestamp = this.#now().toISOString();
      job.status = "completed";
      job.updatedAt = timestamp;
      job.completedAt = timestamp;
      job.completedRunId = input.completedRunId;
      job.completedRunAsOfDate = input.completedRunAsOfDate;
      await this.#writeStore(store);

      return { ...job };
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

  async #readStore(): Promise<RescreenJobStoreFile> {
    try {
      const rawStore = await readFile(this.#storeFile, "utf-8");
      const parsedStore = JSON.parse(rawStore) as Partial<RescreenJobStoreFile>;

      if (!Array.isArray(parsedStore.jobs)) {
        throw new Error("Invalid rescreen job store format.");
      }

      return {
        jobs: normalizeJobs(parsedStore.jobs)
      };
    } catch (error) {
      if (isMissingFileError(error)) {
        return {
          jobs: []
        };
      }

      throw error;
    }
  }

  async #writeStore(store: RescreenJobStoreFile): Promise<void> {
    await mkdir(path.dirname(this.#storeFile), { recursive: true });
    await writeFile(this.#storeFile, JSON.stringify(store, null, 2));
  }

  #filterJobs(
    jobs: RescreenJobRecord[],
    options: RescreenJobListOptions
  ): RescreenJobRecord[] {
    const symbol = options.symbol?.trim().toUpperCase();
    const symbolFilteredJobs = symbol
      ? jobs.filter((job) => job.symbol === symbol)
      : jobs;
    const status = options.status;
    const filteredJobs = status
      ? symbolFilteredJobs.filter((job) => job.status === status)
      : symbolFilteredJobs;

    if (options.limit === undefined) {
      return filteredJobs;
    }

    return filteredJobs.slice(0, options.limit);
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

function normalizeJobs(rawJobs: RescreenJobRecord[]): RescreenJobRecord[] {
  return rawJobs.map((rawJob) => ({
    ...rawJob,
    status: rawJob.status === "completed" ? "completed" : "awaiting_input",
    updatedAt: rawJob.updatedAt || rawJob.createdAt
  }));
}
