"use client";

import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "@/lib/api/client";

let socketInstance: Socket | null = null;

/**
 * Resolves the Socket.IO server origin from `API_BASE_URL` by stripping the `/api` prefix.
 */
function getSocketOrigin(): string {
  return API_BASE_URL.replace(/\/api\/?$/, "");
}

/**
 * Returns a shared Socket.IO client instance for real-time chapter comments and discussions.
 */
export function getRealtimeSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(getSocketOrigin(), {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });
  }
  return socketInstance;
}
