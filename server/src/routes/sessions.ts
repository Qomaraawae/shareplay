import type { FastifyInstance } from "fastify";
import { nanoid } from "nanoid";
import db from "../db/index.js";

export async function sessionRoutes(app: FastifyInstance) {
  app.post("/sessions", async () => {
    const id = nanoid(8);
    const hostToken = `ht_${nanoid(24)}`;
    db.prepare(
      `INSERT INTO sessions (id, host_token, created_at) VALUES (?, ?, ?)`,
    ).run(id, hostToken, Date.now());
    return {
      sessionId: id,
      hostToken,
      joinUrl: `http://192.168.31.217:3000/join/${id}`,
    };
  });

  app.get<{ Params: { id: string } }>("/sessions/:id", async (req, reply) => {
    const s = db
      .prepare(`SELECT * FROM sessions WHERE id = ?`)
      .get(req.params.id) as any;
    if (!s || s.ended_at) return reply.code(404).send({ error: "not_found" });
    return { sessionId: s.id, isPlaying: !!s.is_playing };
  });

  app.post<{ Params: { id: string }; Headers: { "x-host-token": string } }>(
    "/sessions/:id/end",
    async (req, reply) => {
      const s = db
        .prepare(`SELECT host_token FROM sessions WHERE id = ?`)
        .get(req.params.id) as any;
      if (!s || s.host_token !== req.headers["x-host-token"])
        return reply.code(403).send({ error: "forbidden" });
      db.prepare(`UPDATE sessions SET ended_at = ? WHERE id = ?`).run(
        Date.now(),
        req.params.id,
      );
      return { ok: true };
    },
  );
}
