import { createServer } from "node:http";
import { handleRequest } from "./http/router.js";

export function buildServer() {
  return createServer(handleRequest);
}

