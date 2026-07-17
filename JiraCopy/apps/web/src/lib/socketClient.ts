import { io, type Socket } from "socket.io-client";
import { getAccessToken } from "./apiClient";

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (!socket) {
    socket = io({
      auth: (cb) => cb({ token: getAccessToken() ?? "" }),
    });
  }
  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}
