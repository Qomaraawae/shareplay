import Database from "better-sqlite3";
import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
mkdirSync(dirname(config.dbPath), { recursive: true });

const db = new Database(config.dbPath);
const schema = readFileSync(join(__dirname, "schema.sql"), "utf8");
db.exec(schema);

export default db;
