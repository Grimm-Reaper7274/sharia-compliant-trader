import { createServer } from "node:http";
import type { Server } from "node:http";
import type { IssuerSnapshotConnectorService } from "./domain/shariah/issuerSnapshotConnector.ts";
import type { IssuerSnapshotImportService } from "./domain/shariah/issuerSnapshotImport.ts";
import type { ScreeningRunRepository } from "./domain/shariah/repository.ts";
import type { RescreenScheduler } from "./domain/shariah/rescreenScheduler.ts";
import type { RescreenJobService } from "./domain/shariah/rescreenJobService.ts";
import { createRequestHandler } from "./http/router.ts";
import { sendJson } from "./http/sendJson.ts";

export interface AppDependencies {
  screeningRunRepository: ScreeningRunRepository;
  rescreenJobService: RescreenJobService;
  rescreenScheduler: RescreenScheduler;
  issuerSnapshotImportService: IssuerSnapshotImportService;
  issuerSnapshotConnectorService: IssuerSnapshotConnectorService;
}

export function buildServer(dependencies: AppDependencies): Server {
  const handleRequest = createRequestHandler(dependencies);

  return createServer((request, response) => {
    void handleRequest(request, response).catch((error) => {
      console.error("Unhandled request error", error);

      if (response.writableEnded) {
        return;
      }

      sendJson(response, 500, {
        error: "internal_error",
        message: "Unexpected server error."
      });
    });
  });
}
