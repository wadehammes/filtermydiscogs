#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

export const OPEN_PR_RUNBOOKS = [
  "morning-production-health-brief.md",
  "sentry-incident-investigation.md",
  "weekly-ops-health.md",
  "pr-stack-hygiene.md",
  "test-coverage.md",
  "handbook-fallow-drift.md",
  "deep-bug-scan.md",
  "nightly-e2e-suite.md",
  "contact-form-slack-triage.md",
];

export const SCHEDULED_RUNBOOKS = [
  ...OPEN_PR_RUNBOOKS,
  "sentry-feedback-digest.md",
  "release-readiness-brief.md",
  "post-merge-staging-smoke.md",
];

const AUTOMATIONS_DIR = ".cursor/automations";

const matchesAny = (text, patterns) =>
  patterns.some((p) =>
    typeof p === "string" ? text.includes(p) : p.test(text),
  );

export function collectAutomationRunbookViolations(repoRootPath) {
  const dir = path.join(repoRootPath, AUTOMATIONS_DIR);
  const violations = [];

  const hasVerificationLink = (body) =>
    matchesAny(body, [
      "verification-loops-canonical",
      "agent-workflow.md#verification-loops",
    ]);

  const hasPrePushGates = (body) =>
    matchesAny(body, [
      "mise run pr-prep",
      /pnpm lint:all[\s\S]{0,400}pnpm handbook:check[\s\S]{0,400}test:changed/,
      /pnpm lint:all[\s\S]{0,400}test:changed/,
    ]);

  const hasHandbookGate = (body) =>
    matchesAny(body, [
      "handbook:check",
      "mise run pr-prep",
      "pnpm handbook:check",
    ]);

  const hasSection9OrDeferral = (body) => {
    if (body.includes("pnpm test:e2e") || body.includes("ci-full")) {
      return true;
    }
    if (/§9/.test(body)) {
      return true;
    }
    if (/full e2e defer/i.test(body)) {
      return true;
    }
    return false;
  };

  const hasEndOfWork = (body) =>
    matchesAny(body, ["end-of-work-mandatory", "/pre-merge-review"]);

  const hasSessionStart = (body) =>
    body.includes("automation-session-start.md");

  for (const file of SCHEDULED_RUNBOOKS) {
    const full = path.join(dir, file);
    if (!fs.existsSync(full)) {
      violations.push({
        file,
        message:
          "missing runbook file (listed in verify-automation-runbooks.mjs)",
      });
      continue;
    }
    const body = fs.readFileSync(full, "utf8");

    if (!hasSessionStart(body)) {
      violations.push({
        file,
        message:
          "must reference automation-session-start.md in bootstrap / Run path",
      });
    }
    if (!hasEndOfWork(body)) {
      violations.push({
        file,
        message:
          "must reference End of work (end-of-work-mandatory or /pre-merge-review)",
      });
    }

    if (!OPEN_PR_RUNBOOKS.includes(file)) {
      continue;
    }

    if (!hasVerificationLink(body)) {
      violations.push({
        file,
        message:
          "open_pr runbook must link agent-workflow Verification loops (verification-loops-canonical)",
      });
    }
    if (!hasPrePushGates(body)) {
      violations.push({
        file,
        message:
          "open_pr runbook must document pr-prep or lint:all + test:changed pre-push gates",
      });
    }
    if (!hasHandbookGate(body)) {
      violations.push({
        file,
        message:
          "open_pr runbook must mention handbook:check or mise run pr-prep",
      });
    }
    if (!hasSection9OrDeferral(body)) {
      violations.push({
        file,
        message:
          "open_pr runbook must mention §9 / pnpm test:e2e or subscribe_github_ci deferral",
      });
    }
  }

  const prHeadPolicyFiles = [
    "automation-pr-dedup.md",
    "automation-session-start.md",
  ];
  for (const file of prHeadPolicyFiles) {
    const full = path.join(dir, file);
    if (!fs.existsSync(full)) {
      violations.push({
        file,
        message: "missing automation PR head policy file",
      });
      continue;
    }
    const body = fs.readFileSync(full, "utf8");
    if (
      !(
        body.includes("verify:pr-head") &&
        body.includes("verify-pr-head-matches-branch")
      )
    ) {
      violations.push({
        file,
        message:
          "must document pnpm verify:pr-head (verify-pr-head-matches-branch) after open_git_pr / push",
      });
    }
  }

  return violations;
}

export function formatAutomationRunbookViolations(violations) {
  return violations
    .map((v) => `${AUTOMATIONS_DIR}/${v.file}: ${v.message}`)
    .join("\n");
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const violations = collectAutomationRunbookViolations(repoRoot);
  if (violations.length > 0) {
    console.error("verify-automation-runbooks failed:\n");
    console.error(formatAutomationRunbookViolations(violations));
    process.exit(1);
  }
  console.log(
    `verify-automation-runbooks: OK (${SCHEDULED_RUNBOOKS.length} runbooks, ${OPEN_PR_RUNBOOKS.length} open_pr)`,
  );
}
