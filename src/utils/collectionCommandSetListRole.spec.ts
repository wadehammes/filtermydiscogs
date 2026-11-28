import { describe, expect, it } from "@jest/globals";
import {
  coerceCollectionCommandSetListRole,
  formatCollectionCommandSetListRoleLabel,
  isCollectionCommandSetListRole,
  normalizeCollectionCommandSetListRole,
} from "src/utils/collectionCommandSetListRole";

describe("collectionCommandSetListRole", () => {
  it("when role has mixed case, normalizes and formats label", () => {
    expect(normalizeCollectionCommandSetListRole("  PEAK ")).toBe("peak");
    expect(formatCollectionCommandSetListRoleLabel("pivot")).toBe("Pivot");
    expect(isCollectionCommandSetListRole("open")).toBe(true);
    expect(isCollectionCommandSetListRole("opener")).toBe(false);
  });

  it("when model uses legacy DJ words, coerces to canonical roles", () => {
    expect(coerceCollectionCommandSetListRole("Opener")).toBe("open");
    expect(coerceCollectionCommandSetListRole("build-up")).toBe("ramp");
    expect(coerceCollectionCommandSetListRole("Peak time")).toBe("peak");
    expect(coerceCollectionCommandSetListRole("bridge / reset")).toBe("pivot");
    expect(coerceCollectionCommandSetListRole("wind-down closer")).toBe(
      "close",
    );
    expect(formatCollectionCommandSetListRoleLabel("opener")).toBe("Open");
  });
});
