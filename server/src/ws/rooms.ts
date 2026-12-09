import type { WebSocket } from "ws";

export const rooms = new Map<string, Set<WebSocket>>();

export function join(sessionId: string, ws: WebSocket) {
  if (!rooms.has(sessionId)) rooms.set(sessionId, new Set());
  rooms.get(sessionId)!.add(ws);
}

export function leave(sessionId: string, ws: WebSocket) {
  rooms.get(sessionId)?.delete(ws);
  if (rooms.get(sessionId)?.size === 0) rooms.delete(sessionId);
}

export function broadcast(sessionId: string, msg: unknown) {
  const payload = JSON.stringify(msg);
  rooms.get(sessionId)?.forEach((ws) => {
    if (ws.readyState === ws.OPEN) ws.send(payload);
  });
}
