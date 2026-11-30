import path from "node:path";
import { describe, expect, it } from "@jest/globals";
import {
  collectHandbookBiomeLinkViolations,
  formatHandbookBiomeLinkViolations,
} from "src/tests/utils/handbookBiomeLinks";

describe("handbookBiomeLinks", () => {
  it("keeps handbook targets for built-in and GritQL Biome rules resolvable", () => {
    const root = path.resolve(process.cwd());
    const violations = collectHandbookBiomeLinkViolations(root);

    if (violations.length > 0) {
      throw new Error(formatHandbookBiomeLinkViolations(violations));
    }

    expect(violations).toEqual([]);
  });
});
