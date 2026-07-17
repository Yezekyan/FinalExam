import jwt from "jsonwebtoken";
import type { Server, Socket } from "socket.io";
import { env } from "../../config/env";
import { logger } from "../../shared/logger";
import type { AccessTokenPayload } from "../../middleware/auth.middleware";
import { RealtimeClientEvents } from "@flowboard/contracts";
import type { RoomAck } from "@flowboard/contracts";
import { checkProjectRoomAccess, projectRoom } from "./realtime.rooms";
import type { SocketUser } from "./realtime.types";

function socketUser(socket: Socket): SocketUser {
  return socket.data.user as SocketUser;
}

export function initRealtimeGateway(io: Server): void {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== "string" || token.length === 0) {
      next(new Error("UNAUTHENTICATED"));
      return;
    }
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload & AccessTokenPayload;
      if (!payload.sub || !payload.email) {
        next(new Error("UNAUTHENTICATED"));
        return;
      }
      socket.data.user = { id: payload.sub, email: payload.email } satisfies SocketUser;
      next();
    } catch (err) {
      next(new Error(err instanceof jwt.TokenExpiredError ? "TOKEN_EXPIRED" : "UNAUTHENTICATED"));
    }
  });

  io.on("connection", (socket) => {
    socket.on(RealtimeClientEvents.PROJECT_JOIN, async (projectId: unknown, ack?: (res: RoomAck) => void) => {
      const respond = typeof ack === "function" ? ack : () => undefined;
      if (typeof projectId !== "string") {
        respond({ ok: false, code: "VALIDATION_ERROR" });
        return;
      }
      try {
        const denialCode = await checkProjectRoomAccess(socketUser(socket).id, projectId);
        if (denialCode) {
          respond({ ok: false, code: denialCode });
          return;
        }
        await socket.join(projectRoom(projectId));
        respond({ ok: true });
      } catch (err) {
        logger.warn({ err, projectId }, "realtime: project:join failed");
        respond({ ok: false, code: "INTERNAL_ERROR" });
      }
    });

    socket.on(RealtimeClientEvents.PROJECT_LEAVE, async (projectId: unknown, ack?: (res: RoomAck) => void) => {
      const respond = typeof ack === "function" ? ack : () => undefined;
      if (typeof projectId !== "string") {
        respond({ ok: false, code: "VALIDATION_ERROR" });
        return;
      }
      await socket.leave(projectRoom(projectId));
      respond({ ok: true });
    });
  });
}
