import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile } from "node:fs/promises";
import test from "node:test";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { buildServer } from "./app.ts";
import {
  IssuerSnapshotConnectorService,
  NormalizedJsonUrlConnector
} from "./domain/shariah/issuerSnapshotConnector.ts";
import { IssuerSnapshotImportService } from "./domain/shariah/issuerSnapshotImport.ts";
import { RescreenJobService } from "./domain/shariah/rescreenJobService.ts";
import { RescreenScheduler } from "./domain/shariah/rescreenScheduler.ts";
import { FileIssuerSnapshotRepository } from "./infra/shariah/fileIssuerSnapshotRepository.ts";
import { FileRescreenJobRepository } from "./infra/shariah/fileRescreenJobRepository.ts";
import { FileScreeningRunRepository } from "./infra/shariah/fileScreeningRunRepository.ts";

const FIXED_NOW = new Date("2026-03-17T00:00:00.000Z");
const CONNECTOR_SNAPSHOT_URL = "https://snapshots.example.com/hlal.json";

const COMPLIANT_SCREENING_INPUT = {
  symbol: "HLAL",
  companyName: "Halal Systems Inc.",
  asOfDate: "2026-03-17",
  primaryBusinessActivity: "Enterprise software",
  dataSources: [
    {
      sourceType: "company_filing",
      provider: "Issuer Filings",
      documentName: "2025 Annual Report",
      asOfDate: "2025-12-31",
      reference: "Annual report segment and financial note review",
      referenceUrl: "https://example.com/filings/hlal-2025-annual-report",
      covers: ["business_activity", "financials"]
    },
    {
      sourceType: "manual_research",
      provider: "Internal Research",
      documentName: "Business Activity Classification Memo",
      asOfDate: "2026-03-10",
      reference: "Internal activity mapping memo",
      covers: ["business_activity"]
    }
  ],
  prohibitedBusinessActivities: [
    {
      category: "conventional_finance",
      revenueShare: 0.01,
      notes: "Small treasury services rebate"
    }
  ],
  financials: {
    totalAssets: 1_000,
    totalDebt: 200,
    cashAndInterestBearingItems: 150,
    accountsReceivable: 100,
    totalRevenue: 500,
    nonCompliantIncome: 10
  }
};

const COMPLIANT_SNAPSHOT_IMPORT_INPUT = {
  provider: "Issuer Filings API",
  providerSnapshotId: "HLAL-2025-ANNUAL",
  symbol: "HLAL",
  companyName: "Halal Systems Inc.",
  asOfDate: "2026-03-17",
  primaryBusinessActivity: "Enterprise software",
  dataSources: COMPLIANT_SCREENING_INPUT.dataSources,
  sectorClassifications: [
    {
      scheme: "gics",
      code: "45103010",
      label: "Application Software",
      isPrimary: true
    }
  ],
  revenueSegments: [
    {
      name: "Core software licenses",
      businessActivity: "Enterprise software licensing",
      revenueShare: 0.99
    },
    {
      name: "Treasury rebate",
      businessActivity: "Interest-bearing treasury placements",
      revenueShare: 0.01,
      prohibitedCategory: "conventional_finance"
    }
  ],
  financials: COMPLIANT_SCREENING_INPUT.financials,
  notes: "Imported from normalized issuer filing snapshot."
};

interface TestServerContext {
  baseUrl: string;
  storeFile: string;
}

const TEST_LOGGER = {
  error() {},
  info() {}
};

async function withServer(run: (context: TestServerContext) => Promise<void>) {
  const tempRoot = path.join(process.cwd(), ".tmp");
  await mkdir(tempRoot, { recursive: true });

  const tempDir = await mkdtemp(path.join(tempRoot, "screening-tests-"));
  const storeFile = path.join(tempDir, "screening-runs.json");
  const rescreenJobStoreFile = path.join(tempDir, "rescreen-jobs.json");
  const issuerSnapshotStoreFile = path.join(tempDir, "issuer-snapshots.json");
  const screeningRunRepository = new FileScreeningRunRepository(storeFile, {
    now: () => FIXED_NOW
  });
  const rescreenJobRepository = new FileRescreenJobRepository(rescreenJobStoreFile, {
    now: () => FIXED_NOW
  });
  const issuerSnapshotRepository = new FileIssuerSnapshotRepository(
    issuerSnapshotStoreFile,
    {
      now: () => FIXED_NOW
    }
  );
  const issuerSnapshotImportService = new IssuerSnapshotImportService({
    screeningRunRepository,
    snapshotRepository: issuerSnapshotRepository
  });
  const issuerSnapshotConnectorService = new IssuerSnapshotConnectorService({
    importService: issuerSnapshotImportService,
    connectors: [
      new NormalizedJsonUrlConnector({
        fetcher: (async (input) => {
          const url =
            typeof input === "string"
              ? input
              : input instanceof URL
                ? input.toString()
                : input.url;

          if (url === CONNECTOR_SNAPSHOT_URL) {
            return new Response(JSON.stringify(COMPLIANT_SNAPSHOT_IMPORT_INPUT), {
              status: 200,
              headers: {
                "content-type": "application/json"
              }
            });
          }

          return new Response(JSON.stringify({ error: "missing_snapshot" }), {
            status: 404,
            statusText: "Not Found",
            headers: {
              "content-type": "application/json"
            }
          });
        }) as typeof fetch
      })
    ]
  });
  const rescreenJobService = new RescreenJobService({
    screeningRunRepository,
    rescreenJobRepository
  });
  const rescreenScheduler = new RescreenScheduler({
    rescreenJobService,
    enabled: false,
    intervalMs: 60_000,
    runOnStart: false,
    now: () => FIXED_NOW,
    logger: TEST_LOGGER
  });
  const server = buildServer({
    screeningRunRepository,
    rescreenJobService,
    rescreenScheduler,
    issuerSnapshotImportService,
    issuerSnapshotConnectorService
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Server did not expose an address.");
  }

  const baseUrl = `http://127.0.0.1:${(address as AddressInfo).port}`;

  try {
    await run({
      baseUrl,
      storeFile
    });
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve();
      });
    });
  }
}

test("GET /health returns service status", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/health`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(payload, {
      status: "ok",
      service: "backend"
    });
  });
});

test("GET /api/project/phases returns the phased roadmap", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/project/phases`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(payload.phases), true);
    assert.equal(payload.phases[0].id, "phase-0-foundation");
  });
});

test("GET /api/shariah/ruleset returns the ruleset contract", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/ruleset`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.ruleset.assetClass, "listed_equities");
    assert.equal(payload.ruleset.status, "draft");
    assert.equal(payload.ruleset.financialRatioThresholds.debtToAssets, 0.33333);
  });
});

test("GET /api/shariah/rescreen-jobs/scheduler returns scheduler state", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/rescreen-jobs/scheduler`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.scheduler.enabled, false);
    assert.equal(payload.scheduler.started, false);
    assert.equal(payload.scheduler.intervalMs, 60_000);
  });
});

test("RescreenScheduler start schedules interval ticks and runs queue scans", async () => {
  let scheduledHandler: (() => void) | undefined;
  let scheduledIntervalMs = 0;
  let queueCallCount = 0;
  const scheduler = new RescreenScheduler({
    rescreenJobService: {
      async queueDueRuns() {
        queueCallCount += 1;

        return {
          scannedRuns: 2,
          createdJobs: [],
          existingJobs: []
        };
      }
    } as RescreenJobService,
    enabled: true,
    intervalMs: 12_000,
    runOnStart: false,
    now: () => FIXED_NOW,
    scheduleInterval(callback, intervalMs) {
      scheduledHandler = callback;
      scheduledIntervalMs = intervalMs;
      return 1 as ReturnType<typeof setInterval>;
    },
    clearScheduledInterval() {},
    logger: TEST_LOGGER
  });

  scheduler.start();
  assert.equal(scheduler.getState().started, true);
  assert.equal(scheduledIntervalMs, 12_000);
  assert.notEqual(scheduledHandler, undefined);

  await scheduledHandler?.();

  const state = scheduler.getState();
  assert.equal(queueCallCount, 1);
  assert.equal(state.totalRuns, 1);
  assert.equal(state.totalSuccessfulRuns, 1);
  assert.equal(state.lastResult?.scannedRuns, 2);

  scheduler.stop();
});

test("RescreenScheduler skips overlapping runs and records failures", async () => {
  let releaseRun: (() => void) | undefined;
  let queueCallCount = 0;
  const scheduler = new RescreenScheduler({
    rescreenJobService: {
      async queueDueRuns() {
        queueCallCount += 1;

        if (queueCallCount === 1) {
          await new Promise<void>((resolve) => {
            releaseRun = resolve;
          });
        }

        throw new Error("Queue exploded");
      }
    } as RescreenJobService,
    enabled: true,
    intervalMs: 5_000,
    runOnStart: false,
    now: () => FIXED_NOW,
    logger: TEST_LOGGER
  });

  const firstRunPromise = scheduler.triggerNow();
  const skippedRunResult = await scheduler.triggerNow();
  assert.equal(skippedRunResult, null);
  assert.equal(scheduler.getState().totalSkippedRuns, 1);

  releaseRun?.();
  await firstRunPromise;

  const failedRunResult = await scheduler.triggerNow();
  const state = scheduler.getState();

  assert.equal(failedRunResult, null);
  assert.equal(state.totalRuns, 2);
  assert.equal(state.totalFailedRuns, 2);
  assert.equal(state.lastErrorMessage, "Queue exploded");
  assert.equal(queueCallCount, 2);
});

test("POST /api/shariah/ingestion/issuer-snapshots imports a provider snapshot and creates a screening run", async () => {
  await withServer(async ({ baseUrl }) => {
    const importResponse = await fetch(`${baseUrl}/api/shariah/ingestion/issuer-snapshots`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SNAPSHOT_IMPORT_INPUT)
    });
    const importPayload = await importResponse.json();

    const listResponse = await fetch(
      `${baseUrl}/api/shariah/ingestion/issuer-snapshots?symbol=HLAL&provider=Issuer%20Filings%20API`
    );
    const listPayload = await listResponse.json();

    assert.equal(importResponse.status, 200);
    assert.equal(importPayload.snapshot.provider, "Issuer Filings API");
    assert.equal(importPayload.snapshot.providerSnapshotId, "HLAL-2025-ANNUAL");
    assert.equal(importPayload.run.input.sectorClassifications.length, 1);
    assert.equal(importPayload.run.input.revenueSegments.length, 2);
    assert.equal(importPayload.run.input.prohibitedBusinessActivities.length, 1);
    assert.equal(
      importPayload.run.input.prohibitedBusinessActivities[0].category,
      "conventional_finance"
    );
    assert.equal(
      importPayload.run.input.prohibitedBusinessActivities[0].revenueShare,
      0.01
    );
    assert.equal(importPayload.run.result.compliant, true);
    assert.equal(listResponse.status, 200);
    assert.equal(listPayload.snapshots.length, 1);
    assert.equal(listPayload.snapshots[0].screeningRunId, importPayload.run.id);
  });
});

test("GET /api/shariah/ingestion/connectors returns available connector descriptors", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/ingestion/connectors`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.connectors.length, 1);
    assert.equal(payload.connectors[0].id, "normalized_json_url");
    assert.equal(payload.connectors[0].transport, "http_json");
  });
});

test("POST /api/shariah/ingestion/connectors/import fetches a normalized snapshot and creates a screening run", async () => {
  await withServer(async ({ baseUrl }) => {
    const importResponse = await fetch(`${baseUrl}/api/shariah/ingestion/connectors/import`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        connectorId: "normalized_json_url",
        request: {
          url: CONNECTOR_SNAPSHOT_URL
        }
      })
    });
    const importPayload = await importResponse.json();

    assert.equal(importResponse.status, 200);
    assert.equal(importPayload.connector.id, "normalized_json_url");
    assert.equal(importPayload.snapshot.provider, "Issuer Filings API");
    assert.equal(importPayload.run.input.symbol, "HLAL");
    assert.equal(importPayload.run.result.compliant, true);
  });
});

test("POST /api/shariah/ingestion/connectors/import validates connector request payloads", async () => {
  await withServer(async ({ baseUrl }) => {
    const importResponse = await fetch(`${baseUrl}/api/shariah/ingestion/connectors/import`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        connectorId: "normalized_json_url",
        request: {
          url: "http://localhost/internal.json"
        }
      })
    });
    const importPayload = await importResponse.json();

    assert.equal(importResponse.status, 400);
    assert.equal(importPayload.error, "invalid_request");
    assert.equal(
      importPayload.issues.some(
        (issue: { field: string; message: string }) =>
          issue.field === "request.url" &&
          issue.message === "url must use HTTPS."
      ),
      true
    );
    assert.equal(
      importPayload.issues.some(
        (issue: { field: string; message: string }) =>
          issue.field === "request.url" &&
          issue.message === "url hostname is not allowed."
      ),
      true
    );
  });
});

test("POST /api/shariah/ingestion/connectors/import returns 404 for unknown connector ids", async () => {
  await withServer(async ({ baseUrl }) => {
    const importResponse = await fetch(`${baseUrl}/api/shariah/ingestion/connectors/import`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        connectorId: "unknown_connector",
        request: {
          url: CONNECTOR_SNAPSHOT_URL
        }
      })
    });
    const importPayload = await importResponse.json();

    assert.equal(importResponse.status, 404);
    assert.equal(importPayload.error, "connector_not_found");
  });
});

test("POST /api/shariah/ingestion/issuer-snapshots validates malformed issuer snapshot payloads", async () => {
  await withServer(async ({ baseUrl }) => {
    const importResponse = await fetch(`${baseUrl}/api/shariah/ingestion/issuer-snapshots`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SNAPSHOT_IMPORT_INPUT,
        provider: "",
        sectorClassifications: [],
        revenueSegments: [
          {
            name: "Broken segment",
            businessActivity: "",
            revenueShare: 1.2
          }
        ]
      })
    });
    const importPayload = await importResponse.json();

    assert.equal(importResponse.status, 400);
    assert.equal(importPayload.error, "invalid_request");
    assert.equal(Array.isArray(importPayload.issues), true);
    assert.equal(importPayload.issues.length >= 3, true);
  });
});

test("POST /api/shariah/screen returns a compliant screening result", async () => {
  await withServer(async ({ baseUrl, storeFile }) => {
    const response = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const payload = await response.json();
    const rawStore = await readFile(storeFile, "utf-8");
    const persistedStore = JSON.parse(rawStore) as {
      runs: Array<{ result: { compliant: boolean } }>;
    };

    assert.equal(response.status, 200);
    assert.equal(payload.run.result.compliant, true);
    assert.equal(payload.run.result.failedChecks.length, 0);
    assert.equal(payload.run.result.ratios.debtToAssets, 0.2);
    assert.equal(payload.run.result.sourceCoverage.complete, true);
    assert.equal(payload.run.result.sourceCoverage.totalSources, 2);
    assert.equal(payload.run.result.purificationGuidance.required, true);
    assert.equal(payload.run.result.purificationGuidance.purificationRate, 0.02);
    assert.deepEqual(payload.run.result.sourceCoverage.providers, [
      "Internal Research",
      "Issuer Filings"
    ]);
    assert.equal(payload.run.review.nextReviewDate, "2026-06-17");
    assert.equal(payload.run.review.reviewState, "scheduled");
    assert.equal(payload.run.review.reviewDue, false);
    assert.equal(payload.run.reviewStatus, "current");
    assert.equal(payload.run.reviewDecision.status, "pending");
    assert.equal(payload.run.reviewDecisionHistory.length, 0);
    assert.equal(persistedStore.runs.length, 1);
    assert.equal(persistedStore.runs[0].result.compliant, true);
  });
});

test("POST /api/shariah/screenings/:id/purification-estimate returns deterministic totals", async () => {
  await withServer(async ({ baseUrl }) => {
    const screeningResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const screeningPayload = await screeningResponse.json();

    const estimateResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/${screeningPayload.run.id}/purification-estimate`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          shareCount: 100,
          currency: "usd",
          distributions: [
            {
              reference: "Q1 2026 dividend",
              grossAmountPerShare: 0.5
            },
            {
              reference: "Q2 2026 dividend",
              grossAmountPerShare: 0.25
            }
          ]
        })
      }
    );
    const estimatePayload = await estimateResponse.json();

    assert.equal(estimateResponse.status, 200);
    assert.equal(estimatePayload.estimate.symbol, "HLAL");
    assert.equal(estimatePayload.estimate.currency, "USD");
    assert.equal(estimatePayload.estimate.purificationRate, 0.02);
    assert.equal(estimatePayload.estimate.estimatedGrossDistributionTotal, 75);
    assert.equal(estimatePayload.estimate.estimatedPurificationTotal, 1.5);
    assert.equal(
      estimatePayload.estimate.breakdown[0].estimatedPurificationPerShare,
      0.01
    );
  });
});

test("POST /api/shariah/screenings/:id/purification-estimate validates malformed inputs", async () => {
  await withServer(async ({ baseUrl }) => {
    const screeningResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const screeningPayload = await screeningResponse.json();

    const estimateResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/${screeningPayload.run.id}/purification-estimate`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          shareCount: 0,
          currency: "",
          distributions: []
        })
      }
    );
    const estimatePayload = await estimateResponse.json();

    assert.equal(estimateResponse.status, 400);
    assert.equal(estimatePayload.error, "invalid_request");
    assert.equal(Array.isArray(estimatePayload.issues), true);
    assert.equal(estimatePayload.issues.length >= 3, true);
  });
});

test("POST /api/shariah/screenings/:id/purification-estimate returns 404 for unknown runs", async () => {
  await withServer(async ({ baseUrl }) => {
    const estimateResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/missing-run/purification-estimate`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          shareCount: 100,
          currency: "USD",
          distributions: [
            {
              reference: "Q1 2026 dividend",
              grossAmountPerShare: 0.5
            }
          ]
        })
      }
    );
    const estimatePayload = await estimateResponse.json();

    assert.equal(estimateResponse.status, 404);
    assert.equal(estimatePayload.error, "not_found");
  });
});

test("POST /api/shariah/screen returns failed checks for non-compliant issuers", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        prohibitedBusinessActivities: [
          {
            category: "alcohol_and_intoxicants",
            revenueShare: 0.08
          }
        ],
        financials: {
          ...COMPLIANT_SCREENING_INPUT.financials,
          totalDebt: 400,
          nonCompliantIncome: 30
        }
      })
    });
    const payload = await response.json();
    const failedCheckCodes = payload.run.result.failedChecks.map(
      (check: { code: string }) => check.code
    );

    assert.equal(response.status, 200);
    assert.equal(payload.run.result.compliant, false);
    assert.deepEqual(failedCheckCodes, [
      "BUSINESS_ACTIVITY_ALCOHOL_AND_INTOXICANTS_LIMIT",
      "FINANCIAL_RATIO_DEBT_TO_ASSETS",
      "FINANCIAL_RATIO_NON_COMPLIANT_INCOME_TO_REVENUE"
    ]);
  });
});

test("POST /api/shariah/screen requires provenance coverage for both screening areas", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        dataSources: [
          {
            sourceType: "manual_research",
            provider: "Internal Research",
            documentName: "Only business activity memo",
            asOfDate: "2026-03-10",
            reference: "Internal review",
            covers: ["business_activity"]
          }
        ]
      })
    });
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_request");
    assert.equal(
      payload.issues.some(
        (issue: { field: string; message: string }) =>
          issue.field === "dataSources" &&
          issue.message === "dataSources must cover financials."
      ),
      true
    );
  });
});

test("POST /api/shariah/screen validates malformed payloads", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        symbol: "",
        companyName: "Broken Co.",
        asOfDate: "not-a-date",
        primaryBusinessActivity: "",
        dataSources: [],
        prohibitedBusinessActivities: [
          {
            category: "unknown",
            revenueShare: 1.2
          }
        ],
        financials: {
          totalAssets: 0,
          totalDebt: -1,
          cashAndInterestBearingItems: 10,
          accountsReceivable: 5,
          totalRevenue: 0,
          nonCompliantIncome: -1
        }
      })
    });
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_request");
    assert.equal(Array.isArray(payload.issues), true);
    assert.equal(payload.issues.length >= 5, true);
  });
});

test("GET /api/shariah/screenings returns persisted screening history", async () => {
  await withServer(async ({ baseUrl }) => {
    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });

    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "SUKK",
        companyName: "Sukuk Systems Ltd.",
        asOfDate: "2025-12-01"
      })
    });

    const response = await fetch(`${baseUrl}/api/shariah/screenings?symbol=HLAL`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.runs.length, 1);
    assert.equal(payload.runs[0].input.symbol, "HLAL");
    assert.equal(payload.runs[0].review.reviewState, "scheduled");
  });
});

test("POST /api/shariah/screenings/:id/review records an explicit sign-off decision", async () => {
  await withServer(async ({ baseUrl }) => {
    const screeningResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const screeningPayload = await screeningResponse.json();

    const reviewResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/${screeningPayload.run.id}/review`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          status: "approved",
          reviewerRole: "analyst",
          reviewerName: "Amina Noor",
          notes: "Financial ratios and activity mapping reviewed."
        })
      }
    );
    const reviewPayload = await reviewResponse.json();

    const approvedRunsResponse = await fetch(
      `${baseUrl}/api/shariah/screenings?symbol=HLAL&decisionStatus=approved`
    );
    const approvedRunsPayload = await approvedRunsResponse.json();

    assert.equal(reviewResponse.status, 200);
    assert.equal(reviewPayload.run.reviewDecision.status, "approved");
    assert.equal(reviewPayload.run.reviewDecision.reviewerRole, "analyst");
    assert.equal(reviewPayload.run.reviewDecision.reviewerName, "Amina Noor");
    assert.equal(
      reviewPayload.run.reviewDecision.notes,
      "Financial ratios and activity mapping reviewed."
    );
    assert.equal(reviewPayload.run.reviewDecisionHistory.length, 1);
    assert.equal(reviewPayload.run.reviewDecisionHistory[0].status, "approved");
    assert.equal(approvedRunsResponse.status, 200);
    assert.equal(approvedRunsPayload.runs.length, 1);
    assert.equal(approvedRunsPayload.runs[0].reviewDecision.status, "approved");
  });
});

test("POST /api/shariah/screenings/:id/review appends governance history across multiple decisions", async () => {
  await withServer(async ({ baseUrl }) => {
    const screeningResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const screeningPayload = await screeningResponse.json();

    await fetch(
      `${baseUrl}/api/shariah/screenings/${screeningPayload.run.id}/review`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          status: "approved",
          reviewerRole: "analyst",
          reviewerName: "Amina Noor",
          notes: "Initial analyst approval."
        })
      }
    );

    const secondReviewResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/${screeningPayload.run.id}/review`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          status: "rejected",
          reviewerRole: "scholar",
          reviewerName: "Shaykh Idris",
          notes: "Escalated for additional jurisprudential review."
        })
      }
    );
    const secondReviewPayload = await secondReviewResponse.json();

    assert.equal(secondReviewResponse.status, 200);
    assert.equal(secondReviewPayload.run.reviewDecision.status, "rejected");
    assert.equal(secondReviewPayload.run.reviewDecisionHistory.length, 2);
    assert.equal(secondReviewPayload.run.reviewDecisionHistory[0].status, "approved");
    assert.equal(secondReviewPayload.run.reviewDecisionHistory[1].status, "rejected");
  });
});

test("GET /api/shariah/screenings/latest returns the latest run", async () => {
  await withServer(async ({ baseUrl }) => {
    const firstResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const firstPayload = await firstResponse.json();

    const secondResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        financials: {
          ...COMPLIANT_SCREENING_INPUT.financials,
          totalDebt: 400
        }
      })
    });
    const secondPayload = await secondResponse.json();

    const latestResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/latest?symbol=HLAL`
    );
    const latestPayload = await latestResponse.json();
    const supersededResponse = await fetch(
      `${baseUrl}/api/shariah/screenings?symbol=HLAL&status=superseded`
    );
    const supersededPayload = await supersededResponse.json();

    assert.equal(latestResponse.status, 200);
    assert.notEqual(firstPayload.run.id, secondPayload.run.id);
    assert.equal(latestPayload.run.id, secondPayload.run.id);
    assert.equal(secondPayload.run.reviewStatus, "current");
    assert.equal(
      secondPayload.run.comparisonToPrevious.previousRunId,
      firstPayload.run.id
    );
    assert.equal(
      secondPayload.run.comparisonToPrevious.complianceChanged,
      true
    );
    assert.deepEqual(secondPayload.run.comparisonToPrevious.newlyFailedChecks, [
      "FINANCIAL_RATIO_DEBT_TO_ASSETS"
    ]);
    assert.equal(supersededResponse.status, 200);
    assert.equal(supersededPayload.runs.length, 1);
    assert.equal(supersededPayload.runs[0].id, firstPayload.run.id);
    assert.equal(supersededPayload.runs[0].reviewStatus, "superseded");
    assert.equal(supersededPayload.runs[0].supersededByRunId, secondPayload.run.id);
    assert.equal(secondPayload.run.review.reviewState, "scheduled");
  });
});

test("GET /api/shariah/screenings can filter runs that are due for review", async () => {
  await withServer(async ({ baseUrl }) => {
    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "DUE1",
        asOfDate: "2025-12-01"
      })
    });

    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "FRESH1",
        asOfDate: "2026-03-17"
      })
    });

    const response = await fetch(
      `${baseUrl}/api/shariah/screenings?status=current&reviewState=due`
    );
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.runs.length, 1);
    assert.equal(payload.runs[0].input.symbol, "DUE1");
    assert.equal(payload.runs[0].review.reviewDue, true);
    assert.equal(payload.runs[0].review.nextReviewDate, "2026-03-01");
  });
});

test("POST /api/shariah/rescreen-jobs/queue-due queues one awaiting job per due run", async () => {
  await withServer(async ({ baseUrl }) => {
    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "DUEQ",
        asOfDate: "2025-12-01"
      })
    });

    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "FRESHQ",
        asOfDate: "2026-03-17"
      })
    });

    const firstQueueResponse = await fetch(`${baseUrl}/api/shariah/rescreen-jobs/queue-due`, {
      method: "POST"
    });
    const firstQueuePayload = await firstQueueResponse.json();

    const secondQueueResponse = await fetch(`${baseUrl}/api/shariah/rescreen-jobs/queue-due`, {
      method: "POST"
    });
    const secondQueuePayload = await secondQueueResponse.json();

    const jobsResponse = await fetch(
      `${baseUrl}/api/shariah/rescreen-jobs?status=awaiting_input`
    );
    const jobsPayload = await jobsResponse.json();

    assert.equal(firstQueueResponse.status, 200);
    assert.equal(firstQueuePayload.scannedRuns, 1);
    assert.equal(firstQueuePayload.createdJobs.length, 1);
    assert.equal(firstQueuePayload.createdJobs[0].symbol, "DUEQ");
    assert.equal(firstQueuePayload.createdJobs[0].status, "awaiting_input");
    assert.equal(firstQueuePayload.existingJobs.length, 0);
    assert.equal(secondQueueResponse.status, 200);
    assert.equal(secondQueuePayload.scannedRuns, 1);
    assert.equal(secondQueuePayload.createdJobs.length, 0);
    assert.equal(secondQueuePayload.existingJobs.length, 1);
    assert.equal(secondQueuePayload.existingJobs[0].id, firstQueuePayload.createdJobs[0].id);
    assert.equal(jobsResponse.status, 200);
    assert.equal(jobsPayload.jobs.length, 1);
    assert.equal(jobsPayload.jobs[0].sourceRunAsOfDate, "2025-12-01");
  });
});

test("POST /api/shariah/rescreen-jobs/:jobId/execute completes the job and creates a new run", async () => {
  await withServer(async ({ baseUrl }) => {
    const screeningResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "EXEC1",
        asOfDate: "2025-12-01"
      })
    });
    const screeningPayload = await screeningResponse.json();

    const queueResponse = await fetch(`${baseUrl}/api/shariah/rescreen-jobs/queue-due`, {
      method: "POST"
    });
    const queuePayload = await queueResponse.json();

    const executeResponse = await fetch(
      `${baseUrl}/api/shariah/rescreen-jobs/${queuePayload.createdJobs[0].id}/execute`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          ...COMPLIANT_SCREENING_INPUT,
          symbol: "EXEC1",
          asOfDate: "2026-03-18",
          financials: {
            ...COMPLIANT_SCREENING_INPUT.financials,
            totalDebt: 220
          }
        })
      }
    );
    const executePayload = await executeResponse.json();

    const latestResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/latest?symbol=EXEC1`
    );
    const latestPayload = await latestResponse.json();
    const completedJobsResponse = await fetch(
      `${baseUrl}/api/shariah/rescreen-jobs?symbol=EXEC1&status=completed`
    );
    const completedJobsPayload = await completedJobsResponse.json();

    assert.equal(executeResponse.status, 200);
    assert.equal(executePayload.job.status, "completed");
    assert.equal(executePayload.job.completedRunId, executePayload.run.id);
    assert.equal(executePayload.run.input.symbol, "EXEC1");
    assert.equal(executePayload.run.reviewStatus, "current");
    assert.equal(
      executePayload.run.comparisonToPrevious.previousRunId,
      screeningPayload.run.id
    );
    assert.equal(latestResponse.status, 200);
    assert.equal(latestPayload.run.id, executePayload.run.id);
    assert.equal(completedJobsResponse.status, 200);
    assert.equal(completedJobsPayload.jobs.length, 1);
    assert.equal(completedJobsPayload.jobs[0].completedRunAsOfDate, "2026-03-18");
  });
});

test("POST /api/shariah/rescreen-jobs/:jobId/execute rejects stale or mismatched execution input", async () => {
  await withServer(async ({ baseUrl }) => {
    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "EXEC2",
        asOfDate: "2025-12-01"
      })
    });

    const queueResponse = await fetch(`${baseUrl}/api/shariah/rescreen-jobs/queue-due`, {
      method: "POST"
    });
    const queuePayload = await queueResponse.json();

    const executeResponse = await fetch(
      `${baseUrl}/api/shariah/rescreen-jobs/${queuePayload.createdJobs[0].id}/execute`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          ...COMPLIANT_SCREENING_INPUT,
          symbol: "WRONG",
          asOfDate: "2025-12-01"
        })
      }
    );
    const executePayload = await executeResponse.json();

    assert.equal(executeResponse.status, 400);
    assert.equal(executePayload.error, "invalid_request");
    assert.equal(
      executePayload.issues.some(
        (issue: { field: string; message: string }) =>
          issue.field === "symbol" &&
          issue.message === "symbol must match the rescreen job symbol (EXEC2)."
      ),
      true
    );
    assert.equal(
      executePayload.issues.some(
        (issue: { field: string; message: string }) =>
          issue.field === "asOfDate" &&
          issue.message ===
            "asOfDate must be later than the source run asOfDate (2025-12-01)."
      ),
      true
    );
  });
});

test("POST /api/shariah/rescreen-jobs/:jobId/execute rejects jobs whose source run is no longer current", async () => {
  await withServer(async ({ baseUrl }) => {
    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "EXEC3",
        asOfDate: "2025-12-01"
      })
    });

    const queueResponse = await fetch(`${baseUrl}/api/shariah/rescreen-jobs/queue-due`, {
      method: "POST"
    });
    const queuePayload = await queueResponse.json();

    await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify({
        ...COMPLIANT_SCREENING_INPUT,
        symbol: "EXEC3",
        asOfDate: "2026-03-18"
      })
    });

    const executeResponse = await fetch(
      `${baseUrl}/api/shariah/rescreen-jobs/${queuePayload.createdJobs[0].id}/execute`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          ...COMPLIANT_SCREENING_INPUT,
          symbol: "EXEC3",
          asOfDate: "2026-03-19"
        })
      }
    );
    const executePayload = await executeResponse.json();

    assert.equal(executeResponse.status, 409);
    assert.equal(executePayload.error, "job_not_actionable");
    assert.equal(
      executePayload.message,
      "The source screening run is no longer current for this symbol."
    );
  });
});

test("GET /api/shariah/rescreen-jobs validates invalid status queries", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/rescreen-jobs?status=queued`);
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_query");
  });
});

test("POST /api/shariah/screenings/:id/review validates malformed review decisions", async () => {
  await withServer(async ({ baseUrl }) => {
    const screeningResponse = await fetch(`${baseUrl}/api/shariah/screen`, {
      method: "POST",
      headers: {
        "content-type": "application/json"
      },
      body: JSON.stringify(COMPLIANT_SCREENING_INPUT)
    });
    const screeningPayload = await screeningResponse.json();

    const reviewResponse = await fetch(
      `${baseUrl}/api/shariah/screenings/${screeningPayload.run.id}/review`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          status: "pending",
          reviewerRole: "committee",
          reviewerName: "",
          notes: ""
        })
      }
    );
    const reviewPayload = await reviewResponse.json();

    assert.equal(reviewResponse.status, 400);
    assert.equal(reviewPayload.error, "invalid_request");
    assert.equal(Array.isArray(reviewPayload.issues), true);
    assert.equal(reviewPayload.issues.length >= 3, true);
  });
});

test("GET /api/shariah/screenings validates invalid limit queries", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/screenings?limit=0`);
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_query");
  });
});

test("GET /api/shariah/screenings validates invalid status queries", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/api/shariah/screenings?status=archived`);
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_query");
  });
});

test("GET /api/shariah/screenings validates invalid reviewState queries", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(
      `${baseUrl}/api/shariah/screenings?reviewState=expired`
    );
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_query");
  });
});

test("GET /api/shariah/screenings validates invalid decisionStatus queries", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(
      `${baseUrl}/api/shariah/screenings?decisionStatus=waived`
    );
    const payload = await response.json();

    assert.equal(response.status, 400);
    assert.equal(payload.error, "invalid_query");
  });
});

test("unknown routes return 404", async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/missing`);
    const payload = await response.json();

    assert.equal(response.status, 404);
    assert.equal(payload.error, "not_found");
  });
});
