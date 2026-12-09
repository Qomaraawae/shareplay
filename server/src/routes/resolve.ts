import type { FastifyInstance } from "fastify";
import { resolveTrack } from "../lib/resolver.js";

export async function resolveRoutes(app: FastifyInstance) {
  app.get<{
    Querystring: { title: string; artist: string; durationMs?: string };
  }>("/resolve", async (req) => {
    const { title, artist, durationMs } = req.query;
    return resolveTrack({
      title,
      artist,
      album: "",
      durationMs: Number(durationMs ?? 0),
      source: "manual",
    });
  });
}
