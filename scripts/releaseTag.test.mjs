import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  assertValidReleaseTagFormat,
  formatReleaseTagDatePrefix,
  getReleaseCalendarDateEt,
  isValidReleaseTagFormat,
  resolveNextReleaseTag,
} from "./releaseTag.mjs";

describe("releaseTag", () => {
  it("accepts first-of-day and same-day suffix tags", () => {
    assert.equal(isValidReleaseTagFormat("v2026.12.15"), true);
    assert.equal(isValidReleaseTagFormat("v2026.12.15.1"), true);
    assert.equal(isValidReleaseTagFormat("v2026.12.15.12"), true);
  });

  it("rejects legacy semver and invalid calendar tags", () => {
    assert.equal(isValidReleaseTagFormat("v9.0.0"), false);
    assert.equal(isValidReleaseTagFormat("v2026.13.01"), false);
    assert.equal(isValidReleaseTagFormat("v2026.12.15.0"), false);
    assert.equal(isValidReleaseTagFormat("2026.12.15"), false);
  });

  it("when no tags exist for the ET day, returns the bare date tag", () => {
    const date = { year: 2026, month: 12, day: 15 };
    assert.equal(
      resolveNextReleaseTag([], date),
      formatReleaseTagDatePrefix(date),
    );
  });

  it("when the bare date tag exists, returns .1 then increments suffix", () => {
    const date = { year: 2026, month: 12, day: 15 };
    const base = "v2026.12.15";
    assert.equal(resolveNextReleaseTag([base], date), "v2026.12.15.1");
    assert.equal(
      resolveNextReleaseTag([base, "v2026.12.15.1", "v2026.12.15.3"], date),
      "v2026.12.15.4",
    );
  });

  it("getReleaseCalendarDateEt uses America/New_York", () => {
    const utcEvening = new Date("2026-12-16T03:30:00.000Z");
    const parts = getReleaseCalendarDateEt(utcEvening);
    assert.equal(parts.year, 2026);
    assert.equal(parts.month, 12);
    assert.equal(parts.day, 15);
  });

  it("assertValidReleaseTagFormat throws with guidance", () => {
    assert.throws(
      () => assertValidReleaseTagFormat("v8.6.0"),
      /Invalid release tag/,
    );
  });

  it("CLI validate runs when argv uses a relative script path", () => {
    const repoRoot = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
    );
    const ok = spawnSync(
      process.execPath,
      ["scripts/releaseTag.mjs", "validate", "v2026.12.15"],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.equal(
      ok.status,
      0,
      ok.stderr || ok.stdout || "validate should succeed",
    );

    const bad = spawnSync(
      process.execPath,
      ["scripts/releaseTag.mjs", "validate", "v8.0.0"],
      { cwd: repoRoot, encoding: "utf8" },
    );
    assert.notEqual(bad.status, 0);
  });
});
