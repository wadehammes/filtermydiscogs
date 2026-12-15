import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const runner = path.join(scriptDir, "verify-database-env-alignment.mjs");

const run = (envBody, spawnEnv) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fmd-db-env-"));
  const envPath = path.join(dir, ".env");
  fs.writeFileSync(envPath, envBody);
  const childEnv = { ...process.env, ...spawnEnv };
  for (const key of [
    "POSTGRES_URL",
    "DATABASE_URL",
    "DATABASE_URL_POOLED",
    "DIRECT_URL",
  ]) {
    if (spawnEnv?.[key] === undefined) {
      delete childEnv[key];
    }
  }
  const result = spawnSync(
    process.execPath,
    ["--experimental-strip-types", runner, envPath],
    { encoding: "utf8", env: childEnv },
  );
  return { ...result, envPath, dir };
};

test("when pooled URL matches POSTGRES_URL identity, verification passes", () => {
  const base =
    "postgres://user_a:secret@db.prisma.io:5432/postgres?sslmode=require";
  const pooled =
    "postgres://user_a:secret@pooled.db.prisma.io:5432/postgres?sslmode=require";
  const body = `POSTGRES_URL="${base}"\nDATABASE_URL="${base}"\nDATABASE_URL_POOLED="${pooled}"\n`;
  const { status, stdout } = run(body);
  assert.equal(status, 0);
  assert.match(stdout, /OK:/);
});

test("when shell DATABASE_URL disagrees with the env file, verification fails", () => {
  const base =
    "postgres://user_a:secret@db.prisma.io:5432/postgres?sslmode=require";
  const pooled =
    "postgres://user_a:secret@pooled.db.prisma.io:5432/postgres?sslmode=require";
  const body = `POSTGRES_URL="${base}"\nDATABASE_URL="${base}"\nDATABASE_URL_POOLED="${pooled}"\n`;
  const staleShell =
    "postgres://user_b:secret@db.prisma.io:5432/postgres?sslmode=require";
  const { status, stderr } = run(body, { DATABASE_URL: staleShell });
  assert.equal(status, 1);
  assert.match(stderr, /shell environment does not match/);
});

test("when DATABASE_URL_POOLED uses a different user, verification fails", () => {
  const base =
    "postgres://user_a:secret@db.prisma.io:5432/postgres?sslmode=require";
  const pooled =
    "postgres://user_b:secret@pooled.db.prisma.io:5432/postgres?sslmode=require";
  const body = `POSTGRES_URL="${base}"\nDATABASE_URL="${base}"\nDATABASE_URL_POOLED="${pooled}"\n`;
  const { status, stderr } = run(body);
  assert.equal(status, 1);
  assert.match(stderr, /alignment failed/);
});
