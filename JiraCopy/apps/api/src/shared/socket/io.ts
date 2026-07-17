import type http from "node:http";
import { Server } from "socket.io";
import { env } from "../../config/env";

let io: Server | null = null;

export function createSocketServer(httpServer: http.Server): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      credentials: true,
    },
  });
  return io;
}

export function getIO(): Server | null {
  return io;
}
