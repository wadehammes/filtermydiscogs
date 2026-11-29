import { describe, expect, it } from "@jest/globals";
import { resolveCollectionCommandReportPrompt } from "src/utils/resolveCollectionCommandReportPrompt";

describe("resolveCollectionCommandReportPrompt", () => {
  it("when query is empty, uses preview source prompt", () => {
    expect(
      resolveCollectionCommandReportPrompt({
        query: "  ",
        previewSourcePrompt: "  techno set  ",
      }),
    ).toBe("techno set");
  });

  it("when query has text, prefers query over preview source", () => {
    expect(
      resolveCollectionCommandReportPrompt({
        query: "live input",
        previewSourcePrompt: "saved prompt",
      }),
    ).toBe("live input");
  });
});
