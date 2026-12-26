import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  collectAutomationRunbookViolations,
  OPEN_PR_RUNBOOKS,
} from "./verify-automation-runbooks.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

describe("verify-automation-runbooks", () => {
  it("keeps production open_pr runbooks aligned with verification loops policy", () => {
    const violations = collectAutomationRunbookViolations(repoRoot);
    assert.equal(
      violations.length,
      0,
      violations.map((v) => `${v.file}: ${v.message}`).join("\n"),
    );
  });

  it("lists every open_pr runbook from agent-workflow table", () => {
    assert.ok(OPEN_PR_RUNBOOKS.length >= 8);
    assert.ok(OPEN_PR_RUNBOOKS.includes("test-coverage.md"));
    assert.ok(OPEN_PR_RUNBOOKS.includes("weekly-ops-health.md"));
  });
});
