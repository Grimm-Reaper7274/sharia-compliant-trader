import { buildServer } from "./app.js";
import { getServerConfig } from "./config/env.js";

const { host, port } = getServerConfig();
const server = buildServer();

server.listen(port, host, () => {
  console.log(`Backend listening on http://${host}:${port}`);
});

