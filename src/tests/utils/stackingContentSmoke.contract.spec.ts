import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "@jest/globals";
import { STACKING_CONTENT_SMOKE_CASES } from "src/tests/utils/stackingContentSmoke.registry";

const readSpec = (relativePath: string) =>
  readFileSync(join(process.cwd(), relativePath), "utf8");

describe("stackingContentSmoke", () => {
  it.each(STACKING_CONTENT_SMOKE_CASES)(
    "keeps user-visible stacking smoke for $id in $specPath",
    ({ specPath, testTitle }) => {
      expect(readSpec(specPath)).toContain(testTitle);
    },
  );
});
