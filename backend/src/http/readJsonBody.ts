import type { IncomingMessage } from "node:http";

export class RequestBodyError extends Error {
  statusCode: number;
  payload: Record<string, unknown>;

  constructor(
    statusCode: number,
    payload: Record<string, unknown>,
    message = "Invalid request body."
  ) {
    super(message);
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

export async function readJsonBody(
  request: IncomingMessage,
  maxBytes = 1_000_000
): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buffer.length;

    if (totalBytes > maxBytes) {
      throw new RequestBodyError(413, {
        error: "payload_too_large",
        message: `Request body exceeded ${maxBytes} bytes.`
      });
    }

    chunks.push(buffer);
  }

  if (chunks.length === 0) {
    throw new RequestBodyError(400, {
      error: "invalid_json",
      message: "Request body is required."
    });
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf-8"));
  } catch {
    throw new RequestBodyError(400, {
      error: "invalid_json",
      message: "Request body must contain valid JSON."
    });
  }
}
