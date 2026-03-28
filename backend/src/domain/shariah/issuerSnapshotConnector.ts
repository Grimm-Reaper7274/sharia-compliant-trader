import { IssuerSnapshotImportService, validateIssuerSnapshotImportInput } from "./issuerSnapshotImport.ts";
import type { ValidationIssue } from "./screener.ts";

export interface SnapshotConnectorDescriptor {
  id: string;
  label: string;
  description: string;
  transport: "http_json";
}

type ConnectorRequestValidationResult<TData> =
  | {
      ok: true;
      data: TData;
    }
  | {
      ok: false;
      issues: ValidationIssue[];
    };

interface SnapshotConnector<TRequest = unknown> {
  descriptor: SnapshotConnectorDescriptor;
  validateRequest(input: unknown): ConnectorRequestValidationResult<TRequest>;
  fetchRawSnapshot(request: TRequest): Promise<unknown>;
}

interface NormalizedJsonUrlRequest {
  url: string;
  headers?: Record<string, string>;
}

export type ConnectorImportResult =
  | {
      ok: true;
      connector: SnapshotConnectorDescriptor;
      snapshot: Awaited<ReturnType<IssuerSnapshotImportService["importSnapshot"]>>["snapshot"];
      run: Awaited<ReturnType<IssuerSnapshotImportService["importSnapshot"]>>["run"];
    }
  | {
      ok: false;
      error: "connector_not_found" | "invalid_request" | "fetch_failed" | "invalid_snapshot";
      message: string;
      issues?: ValidationIssue[];
    };

export class IssuerSnapshotConnectorService {
  #importService: IssuerSnapshotImportService;
  #connectors: Map<string, SnapshotConnector>;

  constructor(dependencies: {
    importService: IssuerSnapshotImportService;
    connectors: SnapshotConnector[];
  }) {
    this.#importService = dependencies.importService;
    this.#connectors = new Map(
      dependencies.connectors.map((connector) => [connector.descriptor.id, connector])
    );
  }

  listConnectors(): SnapshotConnectorDescriptor[] {
    return [...this.#connectors.values()].map((connector) => connector.descriptor);
  }

  async importFromConnector(
    connectorId: string,
    request: unknown
  ): Promise<ConnectorImportResult> {
    const connector = this.#connectors.get(connectorId);

    if (!connector) {
      return {
        ok: false,
        error: "connector_not_found",
        message: "No issuer snapshot connector matched the requested connectorId."
      };
    }

    const requestValidation = connector.validateRequest(request);

    if (!requestValidation.ok) {
      return {
        ok: false,
        error: "invalid_request",
        message: "Connector request failed validation.",
        issues: requestValidation.issues
      };
    }

    let rawSnapshot: unknown;

    try {
      rawSnapshot = await connector.fetchRawSnapshot(requestValidation.data);
    } catch (error) {
      return {
        ok: false,
        error: "fetch_failed",
        message: error instanceof Error ? error.message : "Connector fetch failed."
      };
    }

    const snapshotValidation = validateIssuerSnapshotImportInput(rawSnapshot);

    if (!snapshotValidation.ok) {
      return {
        ok: false,
        error: "invalid_snapshot",
        message: "Fetched snapshot payload failed validation.",
        issues: snapshotValidation.issues
      };
    }

    const imported = await this.#importService.importSnapshot(snapshotValidation.data);

    return {
      ok: true,
      connector: connector.descriptor,
      snapshot: imported.snapshot,
      run: imported.run
    };
  }
}

interface NormalizedJsonUrlConnectorDependencies {
  fetcher?: typeof fetch;
}

export class NormalizedJsonUrlConnector
  implements SnapshotConnector<NormalizedJsonUrlRequest>
{
  descriptor: SnapshotConnectorDescriptor;
  #fetcher: typeof fetch;

  constructor(dependencies: NormalizedJsonUrlConnectorDependencies = {}) {
    this.descriptor = {
      id: "normalized_json_url",
      label: "Normalized JSON URL",
      description:
        "Fetch an already-normalized issuer snapshot JSON document from an HTTPS URL.",
      transport: "http_json"
    };
    this.#fetcher = dependencies.fetcher ?? fetch;
  }

  validateRequest(
    input: unknown
  ): ConnectorRequestValidationResult<NormalizedJsonUrlRequest> {
    const issues: ValidationIssue[] = [];

    if (!isRecord(input)) {
      return {
        ok: false,
        issues: [
          {
            field: "request",
            message: "request must be a JSON object."
          }
        ]
      };
    }

    const url = input.url;
    const headers = input.headers;

    if (!isNonEmptyString(url)) {
      issues.push({
        field: "request.url",
        message: "url is required."
      });
    }

    let parsedUrl: URL | undefined;

    if (isNonEmptyString(url)) {
      try {
        parsedUrl = new URL(url);
      } catch {
        issues.push({
          field: "request.url",
          message: "url must be a valid absolute URL."
        });
      }
    }

    if (parsedUrl) {
      if (parsedUrl.protocol !== "https:") {
        issues.push({
          field: "request.url",
          message: "url must use HTTPS."
        });
      }

      if (isBlockedHost(parsedUrl.hostname)) {
        issues.push({
          field: "request.url",
          message: "url hostname is not allowed."
        });
      }
    }

    let normalizedHeaders: Record<string, string> | undefined;

    if (headers !== undefined) {
      if (!isRecord(headers)) {
        issues.push({
          field: "request.headers",
          message: "headers must be an object when provided."
        });
      } else {
        normalizedHeaders = {};

        for (const [key, value] of Object.entries(headers)) {
          if (!isNonEmptyString(key) || !isNonEmptyString(value)) {
            issues.push({
              field: "request.headers",
              message: "headers must contain non-empty string keys and values."
            });
            break;
          }

          normalizedHeaders[key] = value.trim();
        }
      }
    }

    if (issues.length > 0 || !parsedUrl) {
      return {
        ok: false,
        issues
      };
    }

    return {
      ok: true,
      data: {
        url: parsedUrl.toString(),
        headers: normalizedHeaders
      }
    };
  }

  async fetchRawSnapshot(request: NormalizedJsonUrlRequest): Promise<unknown> {
    const response = await this.#fetcher(request.url, {
      headers: request.headers
    });

    if (!response.ok) {
      throw new Error(
        `Connector fetch failed with status ${response.status} ${response.statusText}.`
      );
    }

    return response.json();
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isBlockedHost(hostname: string): boolean {
  const normalizedHostname = hostname.toLowerCase();

  if (
    normalizedHostname === "localhost" ||
    normalizedHostname === "::1" ||
    normalizedHostname === "[::1]" ||
    normalizedHostname === "0.0.0.0"
  ) {
    return true;
  }

  if (
    normalizedHostname.startsWith("127.") ||
    normalizedHostname.startsWith("10.") ||
    normalizedHostname.startsWith("192.168.")
  ) {
    return true;
  }

  if (normalizedHostname.startsWith("172.")) {
    const secondOctet = Number.parseInt(normalizedHostname.split(".")[1] ?? "", 10);

    if (secondOctet >= 16 && secondOctet <= 31) {
      return true;
    }
  }

  return false;
}
