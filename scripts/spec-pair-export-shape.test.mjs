import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const behaviorChange = 'await api.saveUserPreferences({ theme: "dark" });';

const bashIsStyleLine = (line) => {
  const out = execFileSync(
    join(root, "scripts/spec-pair-check-style-line.sh"),
    [line],
    { encoding: "utf8" },
  ).trim();
  return out === "ok";
};

describe("spec-pair export shape line classifier", () => {
  it("when the line is a function declaration, treats it as style-only", () => {
    assert.equal(
      bashIsStyleLine("function normalizeUsername(username: string): string {"),
      true,
    );
  });

  it("when the line is a const arrow, treats it as style-only", () => {
    assert.equal(
      bashIsStyleLine(
        "const normalizeUsername = (username: string): string => {",
      ),
      true,
    );
  });

  it("when the line changes behavior, does not treat it as style-only", () => {
    assert.throws(
      () => {
        execFileSync(
          join(root, "scripts/spec-pair-check-style-line.sh"),
          [behaviorChange],
          { encoding: "utf8" },
        );
      },
      (error) => error?.status === 1,
    );
  });
});

const bashIsMechanicalLine = (line) => {
  const out = execFileSync(
    join(root, "scripts/spec-pair-check-mechanical-line.sh"),
    [line],
    { encoding: "utf8" },
  ).trim();
  return out === "ok";
};

describe("spec-pair mechanical lint line classifier", () => {
  it("when the line removes a multi-line union member, treats it as mechanical", () => {
    assert.equal(bashIsMechanicalLine('  | "collection_too_small"'), true);
  });

  it("when the line adds a collapsed string-literal union, treats it as mechanical", () => {
    assert.equal(
      bashIsMechanicalLine(
        '  "collection_too_small" | "deletion_cap_blocked";',
      ),
      true,
    );
  });

  it("when the line adds a collapsed object-literal union, treats it as mechanical", () => {
    assert.equal(
      bashIsMechanicalLine(
        '  { phase: "creating" } | { phase: "adding"; processed: number; total: number };',
      ),
      true,
    );
  });

  it("when the line changes behavior, does not treat it as mechanical-only", () => {
    assert.throws(
      () => {
        execFileSync(
          join(root, "scripts/spec-pair-check-mechanical-line.sh"),
          [behaviorChange],
          { encoding: "utf8" },
        );
      },
      (error) => error?.status === 1,
    );
  });
});
