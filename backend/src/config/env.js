const DEFAULT_PORT = 3000;

function readPort(rawValue) {
  if (!rawValue) {
    return DEFAULT_PORT;
  }

  const parsed = Number.parseInt(rawValue, 10);

  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new Error("PORT must be a positive integer.");
  }

  return parsed;
}

export function getServerConfig(env = process.env) {
  return {
    host: env.HOST || "127.0.0.1",
    port: readPort(env.PORT)
  };
}

