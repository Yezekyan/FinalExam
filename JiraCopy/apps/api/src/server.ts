import http from "node:http";
import { createApp } from "./app";
import { env } from "./config/env";
import { initRealtimeGateway } from "./modules/realtime/realtime.gateway";
import { logger } from "./shared/logger";
import { createSocketServer, getIO } from "./shared/socket/io";

const app = createApp();
const server = http.createServer(app);
initRealtimeGateway(createSocketServer(server));

server.listen(env.PORT, () => {
  logger.info(`FlowBoard API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

function shutdown(signal: string): void {
  logger.info(`Received ${signal}, shutting down gracefully.`);
  const io = getIO();
  if (io) {
    io.close(() => process.exit(0));
    return;
  }
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export { server };
