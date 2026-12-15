import fs from "node:fs";
import { rewritePrismaPostgresDirectHostToPooled } from "../src/lib/databaseUrlEnv.ts";

const envPath = process.argv[2] ?? ".env.local";

const readEnv = (text, key) => {
  const match = text.match(new RegExp(`^${key}=(.+)$`, "m"));
  if (!match) {
    return undefined;
  }
  const raw = match[1].replace(/^["']|["']$/g, "");
  if (
    !raw ||
    raw.startsWith("[") ||
    raw.includes("[SENSITIVE]") ||
    raw.startsWith("eyJ")
  ) {
    return undefined;
  }
  return raw;
};

const postgresUser = (urlString) => {
  try {
    return new URL(urlString).username;
  } catch {
    return undefined;
  }
};

if (!fs.existsSync(envPath)) {
  console.error(`Missing ${envPath}`);
  process.exit(1);
}

const text = fs.readFileSync(envPath, "utf8");
const postgresUrl = readEnv(text, "POSTGRES_URL");
const databaseUrl = readEnv(text, "DATABASE_URL");
const pooledUrl = readEnv(text, "DATABASE_URL_POOLED");

if (!postgresUrl) {
  console.error(
    "POSTGRES_URL is missing or not a usable Postgres URL in this file.",
  );
  process.exit(1);
}

const expectedPooled = rewritePrismaPostgresDirectHostToPooled(postgresUrl);
const pgUser = postgresUser(postgresUrl);
const directUser = databaseUrl ? postgresUser(databaseUrl) : undefined;
const pooledUser = pooledUrl ? postgresUser(pooledUrl) : undefined;
const expectedPooledUser = postgresUser(expectedPooled);

const mismatches = [];

if (directUser && pgUser !== directUser) {
  mismatches.push("DATABASE_URL user does not match POSTGRES_URL");
}

if (!pooledUrl) {
  mismatches.push("DATABASE_URL_POOLED is missing");
} else if (pooledUser !== expectedPooledUser) {
  mismatches.push("DATABASE_URL_POOLED user does not match POSTGRES_URL");
}

if (pooledUrl && pooledUrl !== expectedPooled) {
  try {
    const actual = new URL(pooledUrl);
    const expected = new URL(expectedPooled);
    if (
      actual.hostname !== expected.hostname ||
      actual.username !== expected.username ||
      actual.pathname !== expected.pathname
    ) {
      mismatches.push(
        "DATABASE_URL_POOLED is not the pooled host derived from POSTGRES_URL",
      );
    }
  } catch {
    mismatches.push("DATABASE_URL_POOLED is not a valid URL");
  }
}

if (mismatches.length > 0) {
  console.error(
    `Database env alignment failed for ${envPath}:\n- ${mismatches.join("\n- ")}`,
  );
  console.error(
    "Fix: node --experimental-strip-types scripts/sync-pooled-database-url-from-postgres.ts",
    envPath,
  );
  console.error("Vercel: pnpm db:apply-vercel-database-env production|preview");
  process.exit(1);
}

console.log(
  `OK: POSTGRES_URL, DATABASE_URL, and DATABASE_URL_POOLED align (${pgUser?.slice(0, 8)}…).`,
);
