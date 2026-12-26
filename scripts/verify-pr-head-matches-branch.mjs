#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

export const normalizeFullSha = (sha) =>
  typeof sha === "string" ? sha.trim().toLowerCase() : "";

export function evaluatePrHeadMatchesBranch(input) {
  const branchTip = normalizeFullSha(input.branchTipSha);
  const prHead = normalizeFullSha(input.prHeadSha);

  if (!(branchTip && prHead)) {
    return {
      ok: false,
      reason: "missing branch tip or PR head SHA",
    };
  }

  if (branchTip !== prHead) {
    return {
      ok: false,
      reason: `PR headRefOid (${prHead.slice(0, 7)}) does not match pushed branch tip (${branchTip.slice(0, 7)}). Push again and call open_git_pr, or open a new PR from the current tip.`,
    };
  }

  const branchCommits = input.branchCommitShas ?? [];
  const prCommits = input.prCommitShas ?? [];

  if (branchCommits.length === 0 && prCommits.length === 0) {
    return { ok: true };
  }

  if (branchCommits.length !== prCommits.length) {
    return {
      ok: false,
      reason: `PR lists ${prCommits.length} commit(s) but branch has ${branchCommits.length} since merge-base with staging — the open PR is missing ${branchCommits.length - prCommits.length} commit(s).`,
    };
  }

  for (let i = 0; i < branchCommits.length; i += 1) {
    const branchSha = normalizeFullSha(branchCommits[i]);
    const prSha = normalizeFullSha(prCommits[i]);
    if (branchSha !== prSha) {
      return {
        ok: false,
        reason: `PR commit at index ${i} (${prSha.slice(0, 7)}) does not match branch (${branchSha.slice(0, 7)}).`,
      };
    }
  }

  return { ok: true };
}

const runGit = (args, cwd = repoRoot) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

const runGhJson = (args, cwd = repoRoot) => {
  const out = execFileSync(
    "gh",
    [...args, "--json", "number,headRefOid,commits"],
    {
      cwd,
      encoding: "utf8",
    },
  );
  return JSON.parse(out);
};

export function collectPrHeadMismatch(repoRootPath, options = {}) {
  const base = options.base ?? "staging";
  const branch =
    options.branch ?? runGit(["branch", "--show-current"], repoRootPath);

  const remoteTip = (() => {
    try {
      return runGit(["rev-parse", `origin/${branch}`], repoRootPath);
    } catch {
      return runGit(["rev-parse", branch], repoRootPath);
    }
  })();

  let pr;
  try {
    pr = runGhJson(
      ["pr", "view", "--head", branch, "--base", base],
      repoRootPath,
    );
  } catch {
    return { skipped: true, reason: `no open PR for head ${branch} → ${base}` };
  }

  if (!pr?.headRefOid) {
    return { skipped: true, reason: "gh pr view returned no headRefOid" };
  }

  const mergeBase = runGit(
    ["merge-base", `origin/${base}`, remoteTip],
    repoRootPath,
  );

  const branchCommitShas = runGit(
    ["rev-list", "--reverse", `${mergeBase}..${remoteTip}`],
    repoRootPath,
  )
    .split("\n")
    .filter(Boolean);

  const prCommitShas = (pr.commits ?? []).map((c) => c.oid);

  const verdict = evaluatePrHeadMatchesBranch({
    branchTipSha: remoteTip,
    prHeadSha: pr.headRefOid,
    branchCommitShas,
    prCommitShas,
  });

  if (verdict.ok) {
    return {
      ok: true,
      prNumber: pr.number,
      branch,
      tip: remoteTip,
    };
  }

  return {
    ok: false,
    prNumber: pr.number,
    branch,
    reason: verdict.reason,
  };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const baseIdx = process.argv.indexOf("--base");
  const branchIdx = process.argv.indexOf("--branch");
  const base = baseIdx >= 0 ? process.argv[baseIdx + 1] : "staging";
  const branch = branchIdx >= 0 ? process.argv[branchIdx + 1] : undefined;

  try {
    runGit(["fetch", "origin", base], repoRoot);
    if (branch) {
      runGit(["fetch", "origin", branch], repoRoot);
    }
  } catch {}

  const result = collectPrHeadMismatch(repoRoot, { base, branch });

  if (result.skipped) {
    console.log(`verify-pr-head-matches-branch: skip (${result.reason})`);
    process.exit(0);
  }

  if (result.ok) {
    console.log(
      `verify-pr-head-matches-branch: OK PR #${result.prNumber} head matches origin/${result.branch} @ ${result.tip.slice(0, 7)}`,
    );
    process.exit(0);
  }

  console.error("verify-pr-head-matches-branch failed:");
  console.error(`  branch: origin/${result.branch}`);
  console.error(`  PR: #${result.prNumber}`);
  console.error(`  ${result.reason}`);
  console.error(
    "  Fix: git push -u origin HEAD && open_git_pr (same branch) — never merge until this passes.",
  );
  process.exit(1);
}
