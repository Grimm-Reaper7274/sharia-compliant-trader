import path from "node:path";

const DEFAULT_PORT = 3000;
const DEFAULT_SCREENING_STORE_FILE = path.join(
  process.cwd(),
  "data",
  "screening-runs.json"
);
const DEFAULT_RESCREEN_JOB_STORE_FILE = path.join(
  process.cwd(),
  "data",
  "rescreen-jobs.json"
);
const DEFAULT_ISSUER_SNAPSHOT_STORE_FILE = path.join(
  process.cwd(),
  "data",
  "issuer-snapshots.json"
);
const DEFAULT_RESCREEN_SCHEDULER_INTERVAL_MS = 300_000;

function readBoolean(
  name: string,
  rawValue: string | undefined,
  defaultValue: boolean
): boolean {
  if (rawValue === undefined) {
    return defaultValue;
  }

  if (rawValue === "true") {
    return true;
  }

  if (rawValue === "false") {
    return false;
  }

  throw new Error(`${name} must be either 'true' or 'false'.`);
}

function readPort(rawValue: string | undefined): number {
  if (!rawValue) {
    return DEFAULT_PORT;
  }

  const parsed = Number.parseInt(rawValue, 10);

  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new Error("PORT must be a positive integer.");
  }

  return parsed;
}

function readPositiveInteger(
  name: string,
  rawValue: string | undefined,
  defaultValue: number
): number {
  if (rawValue === undefined) {
    return defaultValue;
  }

  const parsed = Number.parseInt(rawValue, 10);

  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
}

export function getServerConfig(env: NodeJS.ProcessEnv = process.env) {
  return {
    host: env.HOST || "127.0.0.1",
    port: readPort(env.PORT),
    screeningStoreFile: env.SCREENING_STORE_FILE || DEFAULT_SCREENING_STORE_FILE,
    rescreenJobStoreFile:
      env.RESCREEN_JOB_STORE_FILE || DEFAULT_RESCREEN_JOB_STORE_FILE,
    issuerSnapshotStoreFile:
      env.ISSUER_SNAPSHOT_STORE_FILE || DEFAULT_ISSUER_SNAPSHOT_STORE_FILE,
    rescreenSchedulerEnabled: readBoolean(
      "RESCREEN_SCHEDULER_ENABLED",
      env.RESCREEN_SCHEDULER_ENABLED,
      true
    ),
    rescreenSchedulerIntervalMs: readPositiveInteger(
      "RESCREEN_SCHEDULER_INTERVAL_MS",
      env.RESCREEN_SCHEDULER_INTERVAL_MS,
      DEFAULT_RESCREEN_SCHEDULER_INTERVAL_MS
    ),
    rescreenSchedulerRunOnStart: readBoolean(
      "RESCREEN_SCHEDULER_RUN_ON_START",
      env.RESCREEN_SCHEDULER_RUN_ON_START,
      true
    )
  };
}
