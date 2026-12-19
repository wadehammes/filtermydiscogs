import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "@jest/globals";
import { E2E_SMOKE_SPEC_FILES } from "../../../e2e/smokeSpecs.constants";

describe("smokeSpecs.constants", () => {
  it("lists existing Playwright spec files under e2e/", () => {
    const e2eDir = join(__dirname, "../../../e2e");

    for (const file of E2E_SMOKE_SPEC_FILES) {
      expect(existsSync(join(e2eDir, file))).toBe(true);
    }
  });

  it("includes every Playwright spec file under e2e/ whose name contains playback", () => {
    const e2eDir = join(__dirname, "../../../e2e");
    const playbackSpecFiles = readdirSync(e2eDir)
      .filter((file) => file.includes("playback") && file.endsWith(".spec.ts"))
      .sort();

    expect(playbackSpecFiles.length).toBeGreaterThan(0);
    expect([...E2E_SMOKE_SPEC_FILES].sort()).toEqual(
      expect.arrayContaining(playbackSpecFiles),
    );
  });
});
