import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = path.join(root, "scripts", "clean-artifacts.sh");

describe("clean-artifacts.sh", () => {
  it("when --dry-run is passed, exits zero", () => {
    const result = spawnSync("bash", [script, "--dry-run"], {
      cwd: root,
      encoding: "utf8",
    });

    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /dry run complete/);
  });
});
