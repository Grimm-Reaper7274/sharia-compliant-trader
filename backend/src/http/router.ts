import type { IncomingMessage, ServerResponse } from "node:http";
import { PROJECT_PHASES } from "../domain/projectPhases.ts";
import type { IssuerSnapshotConnectorService } from "../domain/shariah/issuerSnapshotConnector.ts";
import type { IssuerSnapshotImportService } from "../domain/shariah/issuerSnapshotImport.ts";
import {
  estimatePurification,
  validatePurificationEstimateInput
} from "../domain/shariah/purification.ts";
import { validateIssuerSnapshotImportInput } from "../domain/shariah/issuerSnapshotImport.ts";
import type { RescreenJobService } from "../domain/shariah/rescreenJobService.ts";
import type { RescreenScheduler } from "../domain/shariah/rescreenScheduler.ts";
import type {
  ScreeningRunDecisionInput,
  ScreeningRunDecisionStatus,
  ScreeningRunRepository,
  ScreeningRunReviewState,
  ScreeningRunReviewStatus
} from "../domain/shariah/repository.ts";
import { SHARIAH_RULESET } from "../domain/shariah/ruleset.ts";
import {
  screenSecurity,
  validateSecurityScreeningInput
} from "../domain/shariah/screener.ts";
import { RequestBodyError, readJsonBody } from "./readJsonBody.ts";
import { sendJson } from "./sendJson.ts";

function buildNotFoundPayload(pathname: string) {
  return {
    error: "not_found",
    message: `No route exists for ${pathname}.`
  };
}

function buildValidationPayload(issues: unknown) {
  return {
    error: "invalid_request",
    message: "Request body failed validation.",
    issues
  };
}

function buildQueryError(message: string) {
  return {
    error: "invalid_query",
    message
  };
}

function readLimit(url: URL): number | undefined {
  const rawLimit = url.searchParams.get("limit");

  if (rawLimit === null) {
    return undefined;
  }

  const parsedLimit = Number.parseInt(rawLimit, 10);

  if (Number.isNaN(parsedLimit) || parsedLimit <= 0) {
    throw new RequestBodyError(
      400,
      buildQueryError("limit must be a positive integer."),
      "Invalid query parameter."
    );
  }

  return parsedLimit;
}

function readReviewStatus(url: URL): ScreeningRunReviewStatus | undefined {
  const rawStatus = url.searchParams.get("status");

  if (rawStatus === null) {
    return undefined;
  }

  if (rawStatus === "current" || rawStatus === "superseded") {
    return rawStatus;
  }

  throw new RequestBodyError(
    400,
    buildQueryError("status must be either 'current' or 'superseded'."),
    "Invalid query parameter."
  );
}

function readReviewState(url: URL): ScreeningRunReviewState | undefined {
  const rawState = url.searchParams.get("reviewState");

  if (rawState === null) {
    return undefined;
  }

  if (rawState === "scheduled" || rawState === "due") {
    return rawState;
  }

  throw new RequestBodyError(
    400,
    buildQueryError("reviewState must be either 'scheduled' or 'due'."),
    "Invalid query parameter."
  );
}

function readDecisionStatus(url: URL): ScreeningRunDecisionStatus | undefined {
  const rawStatus = url.searchParams.get("decisionStatus");

  if (rawStatus === null) {
    return undefined;
  }

  if (
    rawStatus === "pending" ||
    rawStatus === "approved" ||
    rawStatus === "rejected"
  ) {
    return rawStatus;
  }

  throw new RequestBodyError(
    400,
    buildQueryError("decisionStatus must be 'pending', 'approved', or 'rejected'."),
    "Invalid query parameter."
  );
}

function readRescreenJobStatus(
  url: URL
): "awaiting_input" | "completed" | undefined {
  const rawStatus = url.searchParams.get("status");

  if (rawStatus === null) {
    return undefined;
  }

  if (rawStatus === "awaiting_input" || rawStatus === "completed") {
    return rawStatus;
  }

  throw new RequestBodyError(
    400,
    buildQueryError("status must be either 'awaiting_input' or 'completed'."),
    "Invalid query parameter."
  );
}

function validateReviewDecisionInput(body: unknown): {
  ok: true;
  data: ScreeningRunDecisionInput;
} | {
  ok: false;
  issues: Array<{ field: string; message: string }>;
} {
  const issues: Array<{ field: string; message: string }> = [];

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {
      ok: false,
      issues: [
        {
          field: "body",
          message: "Request body must be a JSON object."
        }
      ]
    };
  }

  const status = "status" in body ? body.status : undefined;
  const reviewerRole = "reviewerRole" in body ? body.reviewerRole : undefined;
  const reviewerName = "reviewerName" in body ? body.reviewerName : undefined;
  const notes = "notes" in body ? body.notes : undefined;

  if (status !== "approved" && status !== "rejected") {
    issues.push({
      field: "status",
      message: "status must be either 'approved' or 'rejected'."
    });
  }

  if (reviewerRole !== "analyst" && reviewerRole !== "scholar") {
    issues.push({
      field: "reviewerRole",
      message: "reviewerRole must be either 'analyst' or 'scholar'."
    });
  }

  if (typeof reviewerName !== "string" || reviewerName.trim().length === 0) {
    issues.push({
      field: "reviewerName",
      message: "reviewerName is required."
    });
  }

  if (notes !== undefined && (typeof notes !== "string" || notes.trim().length === 0)) {
    issues.push({
      field: "notes",
      message: "notes must be a non-empty string when provided."
    });
  }

  if (issues.length > 0) {
    return {
      ok: false,
      issues
    };
  }

  return {
    ok: true,
    data: {
      status,
      reviewerRole,
      reviewerName: reviewerName.trim(),
      notes: typeof notes === "string" ? notes.trim() : undefined
    }
  };
}

function validateConnectorImportRequest(body: unknown): {
  ok: true;
  data: {
    connectorId: string;
    request: unknown;
  };
} | {
  ok: false;
  issues: Array<{ field: string; message: string }>;
} {
  const issues: Array<{ field: string; message: string }> = [];

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {
      ok: false,
      issues: [
        {
          field: "body",
          message: "Request body must be a JSON object."
        }
      ]
    };
  }

  const connectorId = "connectorId" in body ? body.connectorId : undefined;

  if (typeof connectorId !== "string" || connectorId.trim().length === 0) {
    issues.push({
      field: "connectorId",
      message: "connectorId is required."
    });
  }

  if (!Object.prototype.hasOwnProperty.call(body, "request")) {
    issues.push({
      field: "request",
      message: "request is required."
    });
  }

  if (issues.length > 0) {
    return {
      ok: false,
      issues
    };
  }

  return {
    ok: true,
    data: {
      connectorId: connectorId.trim(),
      request: body.request
    }
  };
}

export function createRequestHandler(dependencies: {
  screeningRunRepository: ScreeningRunRepository;
  rescreenJobService: RescreenJobService;
  rescreenScheduler: RescreenScheduler;
  issuerSnapshotImportService: IssuerSnapshotImportService;
  issuerSnapshotConnectorService: IssuerSnapshotConnectorService;
}) {
  return async function handleRequest(
    request: IncomingMessage,
    response: ServerResponse
  ) {
    const url = new URL(request.url ?? "/", "http://localhost");

    if (request.method === "GET" && url.pathname === "/health") {
      return sendJson(response, 200, {
        status: "ok",
        service: "backend"
      });
    }

    if (request.method === "GET" && url.pathname === "/api/project/phases") {
      return sendJson(response, 200, {
        phases: PROJECT_PHASES
      });
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/ruleset") {
      return sendJson(response, 200, {
        ruleset: SHARIAH_RULESET
      });
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/screenings") {
      try {
        const symbol = url.searchParams.get("symbol")?.trim().toUpperCase();
        const limit = readLimit(url);
        const reviewStatus = readReviewStatus(url);
        const reviewState = readReviewState(url);
        const decisionStatus = readDecisionStatus(url);
        const runs = await dependencies.screeningRunRepository.listRuns({
          symbol,
          limit,
          reviewStatus,
          reviewState,
          decisionStatus
        });

        return sendJson(response, 200, {
          runs
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/ingestion/issuer-snapshots") {
      try {
        const symbol = url.searchParams.get("symbol")?.trim().toUpperCase();
        const provider = url.searchParams.get("provider")?.trim();
        const limit = readLimit(url);
        const snapshots = await dependencies.issuerSnapshotImportService.listSnapshots({
          symbol,
          provider: provider || undefined,
          limit
        });

        return sendJson(response, 200, {
          snapshots
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/ingestion/connectors") {
      return sendJson(response, 200, {
        connectors: dependencies.issuerSnapshotConnectorService.listConnectors()
      });
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/rescreen-jobs") {
      try {
        const symbol = url.searchParams.get("symbol")?.trim().toUpperCase();
        const limit = readLimit(url);
        const status = readRescreenJobStatus(url);
        const jobs = await dependencies.rescreenJobService.listJobs({
          symbol,
          limit,
          status
        });

        return sendJson(response, 200, {
          jobs
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/rescreen-jobs/scheduler") {
      return sendJson(response, 200, {
        scheduler: dependencies.rescreenScheduler.getState()
      });
    }

    if (request.method === "GET" && url.pathname === "/api/shariah/screenings/latest") {
      const symbol = url.searchParams.get("symbol")?.trim().toUpperCase();
      const run = await dependencies.screeningRunRepository.getLatestRun(symbol || undefined);

      if (!run) {
        return sendJson(response, 404, {
          error: "not_found",
          message: "No screening run matched the query."
        });
      }

      return sendJson(response, 200, {
        run
      });
    }

    if (request.method === "POST" && url.pathname === "/api/shariah/screen") {
      try {
        const body = await readJsonBody(request);
        const validation = validateSecurityScreeningInput(body);

        if (!validation.ok) {
          return sendJson(response, 400, buildValidationPayload(validation.issues));
        }

        const result = screenSecurity(validation.data);
        const run = await dependencies.screeningRunRepository.saveRun(
          validation.data,
          result
        );

        return sendJson(response, 200, {
          run
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    if (request.method === "POST" && url.pathname === "/api/shariah/ingestion/issuer-snapshots") {
      try {
        const body = await readJsonBody(request);
        const validation = validateIssuerSnapshotImportInput(body);

        if (!validation.ok) {
          return sendJson(response, 400, buildValidationPayload(validation.issues));
        }

        const result = await dependencies.issuerSnapshotImportService.importSnapshot(
          validation.data
        );

        return sendJson(response, 200, result);
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    if (request.method === "POST" && url.pathname === "/api/shariah/ingestion/connectors/import") {
      try {
        const body = await readJsonBody(request);
        const validation = validateConnectorImportRequest(body);

        if (!validation.ok) {
          return sendJson(response, 400, buildValidationPayload(validation.issues));
        }

        const result =
          await dependencies.issuerSnapshotConnectorService.importFromConnector(
            validation.data.connectorId,
            validation.data.request
          );

        if (!result.ok) {
          if (result.error === "connector_not_found") {
            return sendJson(response, 404, {
              error: "connector_not_found",
              message: result.message
            });
          }

          if (result.error === "fetch_failed") {
            return sendJson(response, 502, {
              error: "fetch_failed",
              message: result.message
            });
          }

          return sendJson(response, 400, {
            error: result.error,
            message: result.message,
            issues: result.issues ?? []
          });
        }

        return sendJson(response, 200, result);
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    if (request.method === "POST" && url.pathname === "/api/shariah/rescreen-jobs/queue-due") {
      const result = await dependencies.rescreenJobService.queueDueRuns();

      return sendJson(response, 200, result);
    }

    const purificationEstimateRouteMatch = request.method === "POST"
      ? url.pathname.match(/^\/api\/shariah\/screenings\/([^/]+)\/purification-estimate$/)
      : null;

    if (purificationEstimateRouteMatch) {
      try {
        const body = await readJsonBody(request);
        const validation = validatePurificationEstimateInput(body);

        if (!validation.ok) {
          return sendJson(response, 400, buildValidationPayload(validation.issues));
        }

        const run = await dependencies.screeningRunRepository.getRunById(
          purificationEstimateRouteMatch[1]
        );

        if (!run) {
          return sendJson(response, 404, {
            error: "not_found",
            message: "No screening run matched the requested purification route."
          });
        }

        const estimate = estimatePurification(run.id, run.result, validation.data);

        return sendJson(response, 200, {
          estimate
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    const reviewRouteMatch = request.method === "POST"
      ? url.pathname.match(/^\/api\/shariah\/screenings\/([^/]+)\/review$/)
      : null;

    if (reviewRouteMatch) {
      try {
        const body = await readJsonBody(request);
        const validation = validateReviewDecisionInput(body);

        if (!validation.ok) {
          return sendJson(response, 400, buildValidationPayload(validation.issues));
        }

        const run = await dependencies.screeningRunRepository.updateReviewDecision(
          reviewRouteMatch[1],
          validation.data
        );

        if (!run) {
          return sendJson(response, 404, {
            error: "not_found",
            message: "No screening run matched the requested review route."
          });
        }

        return sendJson(response, 200, {
          run
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    const executeRescreenJobRouteMatch = request.method === "POST"
      ? url.pathname.match(/^\/api\/shariah\/rescreen-jobs\/([^/]+)\/execute$/)
      : null;

    if (executeRescreenJobRouteMatch) {
      try {
        const body = await readJsonBody(request);
        const validation = validateSecurityScreeningInput(body);

        if (!validation.ok) {
          return sendJson(response, 400, buildValidationPayload(validation.issues));
        }

        const result = await dependencies.rescreenJobService.executeJob(
          executeRescreenJobRouteMatch[1],
          validation.data
        );

        if (!result.ok) {
          if (result.error === "not_found") {
            return sendJson(response, 404, {
              error: "not_found",
              message: result.message
            });
          }

          if (result.error === "invalid_input") {
            return sendJson(response, 400, {
              error: "invalid_request",
              message: result.message,
              issues: result.issues
            });
          }

          return sendJson(response, 409, {
            error: "job_not_actionable",
            message: result.message
          });
        }

        return sendJson(response, 200, {
          job: result.job,
          run: result.run
        });
      } catch (error) {
        if (error instanceof RequestBodyError) {
          return sendJson(response, error.statusCode, error.payload);
        }

        throw error;
      }
    }

    return sendJson(response, 404, buildNotFoundPayload(url.pathname));
  };
}
