import { apiClient } from "@/services/apiClient";
import type {
  ConnectorDescriptor,
  ProjectPhase,
  PurificationEstimateInput,
  PurificationEstimateResult,
  RescreenJob,
  RescreenSchedulerState,
  ScreeningRunRecord,
  SecurityScreeningInput,
  ShariahRuleset
} from "@/types/shariah";

function buildQuery(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  });

  const serialized = search.toString();
  return serialized ? `?${serialized}` : "";
}

export const shariahApi = {
  async getRuleset() {
    const payload = await apiClient.get<{ ruleset: ShariahRuleset }>("/api/shariah/ruleset");
    return payload.ruleset;
  },
  async getProjectPhases() {
    const payload = await apiClient.get<{ phases: ProjectPhase[] }>("/api/project/phases");
    return payload.phases;
  },
  async listScreenings(options?: {
    symbol?: string;
    limit?: number;
    status?: "current" | "superseded";
    reviewState?: "scheduled" | "due";
    decisionStatus?: "pending" | "approved" | "rejected";
  }) {
    const payload = await apiClient.get<{ runs: ScreeningRunRecord[] }>(
      `/api/shariah/screenings${buildQuery({
        symbol: options?.symbol,
        limit: options?.limit,
        status: options?.status,
        reviewState: options?.reviewState,
        decisionStatus: options?.decisionStatus
      })}`
    );
    return payload.runs;
  },
  async getLatestScreening(symbol?: string) {
    const payload = await apiClient.get<{ run: ScreeningRunRecord }>(
      `/api/shariah/screenings/latest${buildQuery({ symbol })}`
    );
    return payload.run;
  },
  async createScreening(input: SecurityScreeningInput) {
    const payload = await apiClient.post<{ run: ScreeningRunRecord }>(
      "/api/shariah/screen",
      input
    );
    return payload.run;
  },
  async estimatePurification(runId: string, input: PurificationEstimateInput) {
    const payload = await apiClient.post<{ estimate: PurificationEstimateResult }>(
      `/api/shariah/screenings/${runId}/purification-estimate`,
      input
    );
    return payload.estimate;
  },
  async getRescreenJobs(options?: {
    symbol?: string;
    limit?: number;
    status?: "awaiting_input" | "completed";
  }) {
    const payload = await apiClient.get<{ jobs: RescreenJob[] }>(
      `/api/shariah/rescreen-jobs${buildQuery({
        symbol: options?.symbol,
        limit: options?.limit,
        status: options?.status
      })}`
    );
    return payload.jobs;
  },
  async getSchedulerState() {
    const payload = await apiClient.get<{ scheduler: RescreenSchedulerState }>(
      "/api/shariah/rescreen-jobs/scheduler"
    );
    return payload.scheduler;
  },
  async getConnectors() {
    const payload = await apiClient.get<{ connectors: ConnectorDescriptor[] }>(
      "/api/shariah/ingestion/connectors"
    );
    return payload.connectors;
  }
};
