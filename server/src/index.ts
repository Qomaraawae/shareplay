import Fastify from "fastify";
import cors from "@fastify/cors";
import websocket from "@fastify/websocket";
import { config } from "./config.js";
import "./db/index.js";
import { sessionRoutes } from "./routes/sessions.js";
import { resolveRoutes } from "./routes/resolve.js"; // Tambahan
import { registerWs } from "./ws/handler.js";

const app = Fastify({ logger: true });

await app.register(cors, { origin: config.webOrigin });
await app.register(websocket);

await app.register(sessionRoutes, { prefix: "/api" });
await app.register(resolveRoutes, { prefix: "/api" }); // Tambahan
await registerWs(app);

app.get("/health", async () => ({ ok: true }));

await app.listen({ port: config.port, host: config.host });
console.log(`Server on http://localhost:${config.port}`);
