import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  ImportedIssuerSnapshotListOptions,
  ImportedIssuerSnapshotRecord,
  ImportedIssuerSnapshotRepository
} from "../../domain/shariah/issuerSnapshotRepository.ts";
import type { IssuerSnapshotImportInput } from "../../domain/shariah/issuerSnapshotImport.ts";
import type { SecurityScreeningInput } from "../../domain/shariah/screener.ts";

interface SnapshotStoreFile {
  snapshots: ImportedIssuerSnapshotRecord[];
}

interface FileIssuerSnapshotRepositoryOptions {
  now?: () => Date;
}

export class FileIssuerSnapshotRepository
  implements ImportedIssuerSnapshotRepository
{
  #storeFile: string;
  #pendingOperation: Promise<void>;
  #now: () => Date;

  constructor(
    storeFile: string,
    options: FileIssuerSnapshotRepositoryOptions = {}
  ) {
    this.#storeFile = storeFile;
    this.#pendingOperation = Promise.resolve();
    this.#now = options.now ?? (() => new Date());
  }

  async saveSnapshot(
    input: IssuerSnapshotImportInput,
    derivedScreeningInput: SecurityScreeningInput,
    screeningRunId: string
  ): Promise<ImportedIssuerSnapshotRecord> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const snapshot: ImportedIssuerSnapshotRecord = {
        id: randomUUID(),
        createdAt: this.#now().toISOString(),
        provider: input.provider,
        providerSnapshotId: input.providerSnapshotId,
        notes: input.notes,
        input,
        derivedScreeningInput,
        screeningRunId
      };

      store.snapshots.unshift(snapshot);
      await this.#writeStore(store);

      return { ...snapshot };
    });
  }

  async listSnapshots(
    options: ImportedIssuerSnapshotListOptions = {}
  ): Promise<ImportedIssuerSnapshotRecord[]> {
    return this.#withLock(async () => {
      const store = await this.#readStore();
      const filteredSnapshots = this.#filterSnapshots(store.snapshots, options);

      return filteredSnapshots.map((snapshot) => ({ ...snapshot }));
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

  async #readStore(): Promise<SnapshotStoreFile> {
    try {
      const rawStore = await readFile(this.#storeFile, "utf-8");
      const parsedStore = JSON.parse(rawStore) as Partial<SnapshotStoreFile>;

      if (!Array.isArray(parsedStore.snapshots)) {
        throw new Error("Invalid issuer snapshot store format.");
      }

      return {
        snapshots: parsedStore.snapshots
      };
    } catch (error) {
      if (isMissingFileError(error)) {
        return {
          snapshots: []
        };
      }

      throw error;
    }
  }

  async #writeStore(store: SnapshotStoreFile): Promise<void> {
    await mkdir(path.dirname(this.#storeFile), { recursive: true });
    await writeFile(this.#storeFile, JSON.stringify(store, null, 2));
  }

  #filterSnapshots(
    snapshots: ImportedIssuerSnapshotRecord[],
    options: ImportedIssuerSnapshotListOptions
  ): ImportedIssuerSnapshotRecord[] {
    const symbol = options.symbol?.trim().toUpperCase();
    const symbolFilteredSnapshots = symbol
      ? snapshots.filter((snapshot) => snapshot.input.symbol === symbol)
      : snapshots;
    const provider = options.provider?.trim().toLowerCase();
    const filteredSnapshots = provider
      ? symbolFilteredSnapshots.filter(
          (snapshot) => snapshot.provider.toLowerCase() === provider
        )
      : symbolFilteredSnapshots;

    if (options.limit === undefined) {
      return filteredSnapshots;
    }

    return filteredSnapshots.slice(0, options.limit);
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
