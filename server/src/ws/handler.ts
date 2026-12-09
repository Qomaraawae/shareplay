import type { FastifyInstance } from "fastify";
import type { WebSocket } from "ws";
import db from "../db/index.js";
import { join, leave, broadcast } from "./rooms.js";
import { resolveTrack } from "../lib/resolver.js";

interface ConnMeta {
  role: "host" | "listener";
  sessionId: string;
}
const meta = new WeakMap<WebSocket, ConnMeta>();

export async function registerWs(app: FastifyInstance) {
  app.get("/ws", { websocket: true }, (socket: WebSocket, req) => {
    const url = new URL(req.url!, "http://localhost");
    const sessionId = url.searchParams.get("session") ?? "";
    const role = (url.searchParams.get("role") ?? "listener") as
      | "host"
      | "listener";
    const token = url.searchParams.get("token") ?? "";

    const sess = db
      .prepare(`SELECT * FROM sessions WHERE id = ?`)
      .get(sessionId) as any;
    if (!sess || sess.ended_at) {
      socket.close(4004, "not_found");
      return;
    }
    if (role === "host" && sess.host_token !== token) {
      socket.close(4003, "forbidden");
      return;
    }

    meta.set(socket, { role, sessionId });
    join(sessionId, socket);
    socket.send(JSON.stringify(buildState(sessionId)));

    socket.on("message", async (raw) => {
      const m = meta.get(socket)!;
      if (m.role !== "host") {
        socket.send(JSON.stringify({ type: "error", code: "forbidden" }));
        return;
      }
      await handleHost(m.sessionId, raw.toString());
    });

    socket.on("close", () => leave(sessionId, socket));
  });
}

async function handleHost(sessionId: string, raw: string) {
  let msg: any;
  try {
    msg = JSON.parse(raw);
  } catch {
    return;
  }

  switch (msg.type) {
    case "track.change": {
      // 1. Kirim status awal (loading) agar WebSocket tidak diputus browser
      db.prepare(
        `UPDATE sessions SET position_ms=?, is_playing=?, server_ts=? WHERE id=?`,
      ).run(msg.positionMs ?? 0, msg.isPlaying ? 1 : 0, Date.now(), sessionId);
      broadcast(sessionId, buildState(sessionId));

      // 2. Proses pencarian YouTube (butuh waktu)
      const resolved = await resolveTrack(msg.track);

      // 3. Kirim data lagu yang sudah lengkap
      db.prepare(
        `UPDATE sessions SET current_track=?, position_ms=?, is_playing=?, server_ts=? WHERE id=?`,
      ).run(
        JSON.stringify(resolved),
        msg.positionMs ?? 0,
        msg.isPlaying ? 1 : 0,
        Date.now(),
        sessionId,
      );
      broadcast(sessionId, buildState(sessionId));
      break;
    }
    case "playback.update": {
      db.prepare(
        `UPDATE sessions SET position_ms=?, is_playing=?, server_ts=? WHERE id=?`,
      ).run(msg.positionMs ?? 0, msg.isPlaying ? 1 : 0, Date.now(), sessionId);
      broadcast(sessionId, buildState(sessionId));
      break;
    }
    case "queue.set": {
      db.prepare(`DELETE FROM queue_items WHERE session_id=?`).run(sessionId);
      const stmt = db.prepare(
        `INSERT INTO queue_items (id, session_id, track, sort_order, added_at) VALUES (?, ?, ?, ?, ?)`,
      );
      (msg.queue ?? []).forEach((t: any, i: number) => {
        stmt.run(
          `${sessionId}_${i}_${Date.now()}`,
          sessionId,
          JSON.stringify(t),
          i,
          Date.now(),
        );
      });
      broadcast(sessionId, buildState(sessionId));
      break;
    }
    case "session.end": {
      db.prepare(`UPDATE sessions SET ended_at=? WHERE id=?`).run(
        Date.now(),
        sessionId,
      );
      broadcast(sessionId, { type: "ended", reason: "host_ended" });
      break;
    }
  }
}

function buildState(sessionId: string) {
  const s = db
    .prepare(`SELECT * FROM sessions WHERE id=?`)
    .get(sessionId) as any;
  const q = db
    .prepare(
      `SELECT track FROM queue_items WHERE session_id=? ORDER BY sort_order`,
    )
    .all(sessionId) as any[];
  return {
    type: "state",
    sessionId,
    currentTrack: s.current_track ? JSON.parse(s.current_track) : null,
    positionMs: s.position_ms ?? 0,
    isPlaying: !!s.is_playing,
    serverTs: s.server_ts ?? Date.now(),
    queue: q.map((r) => JSON.parse(r.track)),
  };
}
