export const config = {
  port: Number(process.env.PORT ?? 8080),
  host: process.env.HOST ?? "0.0.0.0",
  dbPath: process.env.DB_PATH ?? "./data/shareplay.db",
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
};
