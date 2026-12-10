import { beforeEach, describe, expect, it } from "@jest/globals";
import { CratesClientPageObject } from "src/components/Crates/CratesClient.po";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import {
  expectPortaledPopupAttachedToBody,
  openFilterSelect,
} from "src/tests/filterControlTestHelpers";
import { screen, waitFor } from "test-utils";

let po: CratesClientPageObject;

describe("CratesClient", () => {
  beforeEach(() => {
    po = new CratesClientPageObject();
  });

  it("renders the crates hub with links to each crate", async () => {
    po.renderCratesHub();

    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: /Weekend Set/i }),
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Crates" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Weekend Set/i })).toHaveAttribute(
      "href",
      "/crates/crate-a",
    );
    expect(screen.getByRole("link", { name: /Deep Cuts/i })).toHaveAttribute(
      "href",
      "/crates/crate-b",
    );
    expect(screen.getByText("4 releases")).toBeInTheDocument();
    expect(screen.getByText("Default")).toBeInTheDocument();
    expect(screen.getByText(/2 crates/i)).toBeInTheDocument();
    const crateCountStatus = screen.getByRole("status", { name: "2 crates" });
    expect(crateCountStatus).toBeInTheDocument();
    expect(crateCountStatus).toHaveAttribute("aria-live", "polite");
  });

  it("announces a singular crate count in the hub header status", async () => {
    po.renderCratesHub([
      crateWithCountFactory.build({
        id: "crate-only",
        name: "Solo Crate",
        is_default: true,
        releaseCount: 1,
      }),
    ]);

    await waitFor(() => {
      expect(
        screen.getByRole("status", { name: "1 crate" }),
      ).toBeInTheDocument();
    });
  });
});

describe("CrateDetailClient", () => {
  beforeEach(() => {
    po = new CratesClientPageObject();
  });

  it("renders the crate detail workspace with table shell", async () => {
    po.renderCrateDetail();

    await waitFor(() => {
      expect(
        screen.getByRole("combobox", { name: /Select crate/i }),
      ).toHaveTextContent("Weekend Set (0)");
    });

    expect(screen.getByTestId(po.detailTestId)).toBeInTheDocument();
    expect(screen.getByTestId("fmdCrateReleasesTable")).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdCrateDetailHeaderActions"),
    ).toBeInTheDocument();
  });

  it("portals the crate selector listbox to document.body", async () => {
    po.renderCrateDetail();

    await waitFor(() => {
      expect(
        screen.getByRole("combobox", { name: /Select crate/i }),
      ).toBeEnabled();
    });

    await openFilterSelect("Select crate");

    expectPortaledPopupAttachedToBody(
      screen.getByRole("listbox", { name: "Select crate" }),
    );
  });
});
