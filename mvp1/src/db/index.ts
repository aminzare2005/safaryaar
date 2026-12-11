import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const dbPath = path.resolve(process.cwd(), process.env.DATABASE_URL ?? "./data/tours.db");

function ensureDirectory(filePath: string) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const globalForDb = globalThis as unknown as {
  __sqlite?: Database.Database;
};

function getSqlite(): Database.Database {
  if (!globalForDb.__sqlite) {
    ensureDirectory(dbPath);
    const sqlite = new Database(dbPath);
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");
    globalForDb.__sqlite = sqlite;
  }
  return globalForDb.__sqlite;
}

export const sqlite = getSqlite();
export const db = drizzle(sqlite, { schema });
