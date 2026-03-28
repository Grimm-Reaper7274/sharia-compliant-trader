import { PROJECT_PHASES } from "../domain/projectPhases.js";
import { SHARIAH_RULESET } from "../domain/shariah/ruleset.js";
import { sendJson } from "./sendJson.js";

function buildNotFoundPayload(pathname) {
  return {
    error: "not_found",
    message: `No route exists for ${pathname}.`
  };
}

export function handleRequest(request, response) {
  const url = new URL(request.url, "http://localhost");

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

  return sendJson(response, 404, buildNotFoundPayload(url.pathname));
}

