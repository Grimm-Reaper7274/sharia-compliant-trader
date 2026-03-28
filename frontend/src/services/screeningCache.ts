import { readStorageValue, writeStorageValue } from "@/lib/storage";
import type { ScreeningRunRecord } from "@/types/shariah";

const STORAGE_KEY = "sct-screening-runs";

function sortRuns(runs: ScreeningRunRecord[]) {
  return [...runs].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export function getCachedRuns() {
  return sortRuns(readStorageValue<ScreeningRunRecord[]>(STORAGE_KEY) ?? []);
}

export function saveCachedRuns(runs: ScreeningRunRecord[]) {
  writeStorageValue(STORAGE_KEY, sortRuns(runs));
}

export function mergeScreeningRuns(...groups: ScreeningRunRecord[][]) {
  const map = new Map<string, ScreeningRunRecord>();

  groups.flat().forEach((run) => {
    map.set(run.id, run);
  });

  return sortRuns([...map.values()]);
}

export function cacheRun(run: ScreeningRunRecord) {
  const existing = getCachedRuns().filter((entry) => entry.id !== run.id);

  if (run.reviewStatus === "current") {
    existing.forEach((entry) => {
      if (entry.input.symbol === run.input.symbol && entry.reviewStatus === "current") {
        entry.reviewStatus = "superseded";
        entry.supersededByRunId = run.id;
      }
    });
  }

  saveCachedRuns([run, ...existing]);
}

export function getCachedRunById(runId: string) {
  return getCachedRuns().find((run) => run.id === runId) ?? null;
}
