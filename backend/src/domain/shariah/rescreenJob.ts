export type RescreenJobStatus = "awaiting_input" | "completed";
export type RescreenJobTrigger = "scheduled_review_due";

export interface RescreenJobRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  symbol: string;
  status: RescreenJobStatus;
  trigger: RescreenJobTrigger;
  sourceRunId: string;
  sourceRunAsOfDate: string;
  sourceNextReviewDate: string;
  completedAt?: string;
  completedRunId?: string;
  completedRunAsOfDate?: string;
}

export interface RescreenJobListOptions {
  symbol?: string;
  status?: RescreenJobStatus;
  limit?: number;
}

export interface CreateRescreenJobInput {
  symbol: string;
  trigger: RescreenJobTrigger;
  sourceRunId: string;
  sourceRunAsOfDate: string;
  sourceNextReviewDate: string;
}

export interface CompleteRescreenJobInput {
  completedRunId: string;
  completedRunAsOfDate: string;
}

export interface RescreenJobRepository {
  listJobs(options?: RescreenJobListOptions): Promise<RescreenJobRecord[]>;
  getJob(jobId: string): Promise<RescreenJobRecord | null>;
  findAwaitingJobForSourceRun(sourceRunId: string): Promise<RescreenJobRecord | null>;
  createJob(input: CreateRescreenJobInput): Promise<RescreenJobRecord>;
  completeJob(
    jobId: string,
    input: CompleteRescreenJobInput
  ): Promise<RescreenJobRecord | null>;
}
