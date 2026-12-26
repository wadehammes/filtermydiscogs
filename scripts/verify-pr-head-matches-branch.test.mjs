import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { evaluatePrHeadMatchesBranch } from "./verify-pr-head-matches-branch.mjs";

describe("evaluatePrHeadMatchesBranch", () => {
  it("when PR head differs from branch tip, fails", () => {
    const result = evaluatePrHeadMatchesBranch({
      branchTipSha: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      prHeadSha: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      branchCommitShas: ["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"],
      prCommitShas: ["bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"],
    });
    assert.equal(result.ok, false);
  });

  it("when heads match but PR is missing commits, fails", () => {
    const tip = "cccccccccccccccccccccccccccccccccccccccc";
    const older = "dddddddddddddddddddddddddddddddddddddddd";
    const result = evaluatePrHeadMatchesBranch({
      branchTipSha: tip,
      prHeadSha: tip,
      branchCommitShas: [older, tip],
      prCommitShas: [older],
    });
    assert.equal(result.ok, false);
    assert.match(String(result.reason), /missing 1 commit/);
  });

  it("when head and commit lists match, passes", () => {
    const tip = "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";
    const older = "ffffffffffffffffffffffffffffffffffffffff";
    const result = evaluatePrHeadMatchesBranch({
      branchTipSha: tip,
      prHeadSha: tip,
      branchCommitShas: [older, tip],
      prCommitShas: [older, tip],
    });
    assert.equal(result.ok, true);
  });
});
