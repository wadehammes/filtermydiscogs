import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const guard = join(root, "scripts/guard-local-database-mutation.sh");

const runGuard = (extraEnv = {}) =>
  spawnSync("bash", [guard, "mutate"], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, ...extraEnv },
  });

describe("guard-local-database-mutation", () => {
  it("allows mutate when deploy pipeline flag is set", () => {
    const result = runGuard({ FMD_PRISMA_DEPLOY_PIPELINE: "1" });
    assert.equal(result.status, 0);
  });

  it("blocks mutate when .env.local targets production", () => {
    const dir = mkdtempSync(join(tmpdir(), "fmd-guard-"));
    const envFile = join(dir, ".env.local");
    writeFileSync(envFile, "FMD_DATABASE_TARGET=production\n");

    const result = runGuard({ FMD_GUARD_ENV_FILE: envFile });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refusing mutating Prisma against production/);
  });

  it("allows mutate when .env.local targets preview", () => {
    const dir = mkdtempSync(join(tmpdir(), "fmd-guard-"));
    const envFile = join(dir, ".env.local");
    writeFileSync(envFile, "FMD_DATABASE_TARGET=preview\n");

    const result = runGuard({ FMD_GUARD_ENV_FILE: envFile });
    assert.equal(result.status, 0);
  });
});
