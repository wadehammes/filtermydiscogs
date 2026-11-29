import { describe, expect, it } from "@jest/globals";
import {
  collectionCommandSetListPickReportFormResolverSchema,
  parseCollectionCommandSetListPickReportForm,
} from "src/lib/validation/collectionCommandSetListPickReport.schemas";

describe("collectionCommandSetListPickReport schemas", () => {
  it("requires a pick report category", () => {
    expect(() =>
      collectionCommandSetListPickReportFormResolverSchema.parse({
        category: "",
        note: "",
      }),
    ).toThrow();
  });

  it("parses category and trims optional note", () => {
    expect(
      parseCollectionCommandSetListPickReportForm({
        category: "pick_wrong_role",
        note: "  too peak for slot one  ",
      }),
    ).toEqual({
      category: "pick_wrong_role",
      note: "too peak for slot one",
    });
  });
});
