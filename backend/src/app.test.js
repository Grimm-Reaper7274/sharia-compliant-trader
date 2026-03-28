import assert from "node:assert/strict";
import test from "node:test";
import { buildServer } from "./app.js";

async function withServer(run) {
  const server = buildServer();

  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve, reject) => {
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
  await withServer(async (baseUrl) => {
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
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/project/phases`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(Array.isArray(payload.phases), true);
    assert.equal(payload.phases[0].id, "phase-0-foundation");
  });
});

test("GET /api/shariah/ruleset returns the ruleset contract", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/shariah/ruleset`);
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.equal(payload.ruleset.assetClass, "listed_equities");
    assert.equal(payload.ruleset.status, "draft");
  });
});

test("unknown routes return 404", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/missing`);
    const payload = await response.json();

    assert.equal(response.status, 404);
    assert.equal(payload.error, "not_found");
  });
});
