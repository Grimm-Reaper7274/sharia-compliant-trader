import { buildServer } from "./app.ts";
import { getServerConfig } from "./config/env.ts";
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

const {
  host,
  port,
  screeningStoreFile,
  rescreenJobStoreFile,
  issuerSnapshotStoreFile,
  rescreenSchedulerEnabled,
  rescreenSchedulerIntervalMs,
  rescreenSchedulerRunOnStart
} = getServerConfig();
const screeningRunRepository = new FileScreeningRunRepository(screeningStoreFile);
const rescreenJobRepository = new FileRescreenJobRepository(rescreenJobStoreFile);
const issuerSnapshotRepository = new FileIssuerSnapshotRepository(
  issuerSnapshotStoreFile
);
const issuerSnapshotImportService = new IssuerSnapshotImportService({
  screeningRunRepository,
  snapshotRepository: issuerSnapshotRepository
});
const issuerSnapshotConnectorService = new IssuerSnapshotConnectorService({
  importService: issuerSnapshotImportService,
  connectors: [new NormalizedJsonUrlConnector()]
});
const rescreenJobService = new RescreenJobService({
  screeningRunRepository,
  rescreenJobRepository
});
const rescreenScheduler = new RescreenScheduler({
  rescreenJobService,
  enabled: rescreenSchedulerEnabled,
  intervalMs: rescreenSchedulerIntervalMs,
  runOnStart: rescreenSchedulerRunOnStart
});
const server = buildServer({
  screeningRunRepository,
  rescreenJobService,
  rescreenScheduler,
  issuerSnapshotImportService,
  issuerSnapshotConnectorService
});

server.on("close", () => {
  rescreenScheduler.stop();
});

server.listen(port, host, () => {
  rescreenScheduler.start();
  console.log(`Backend listening on http://${host}:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    rescreenScheduler.stop();
    server.close(() => {
      process.exit(0);
    });
  });
}
