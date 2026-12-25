import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  OPEN_PR_RUNBOOKS,
  collectAutomationRunbookViolations,
} from "./verify-automation-runbooks.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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