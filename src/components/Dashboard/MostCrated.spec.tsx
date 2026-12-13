import { beforeEach, describe, expect, it } from "@jest/globals";
import { MostCratedPageObject } from "src/components/Dashboard/MostCrated.po";
import { screen, waitFor } from "test-utils";

let po: MostCratedPageObject;

describe("MostCrated", () => {
  beforeEach(() => {
    po = new MostCratedPageObject();
  });

  it("when releases load, announces crate counts for screen readers", async () => {
    po.renderMostCrated();

    await waitFor(() => {
      expect(
        screen.getByRole("status", { name: "3 crates" }),
      ).toBeInTheDocument();
    });

    expect(screen.getByRole("status", { name: "1 crate" })).toBeInTheDocument();
  });
});
