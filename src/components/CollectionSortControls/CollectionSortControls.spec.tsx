import { beforeEach, describe, expect, it } from "@jest/globals";
import { CollectionSortControlsPageObject } from "src/components/CollectionSortControls/CollectionSortControls.po";
import { SortValues } from "src/constants/sortValues";
import { screen } from "test-utils";

let po: CollectionSortControlsPageObject;

describe("CollectionSortControls", () => {
  beforeEach(() => {
    po = new CollectionSortControlsPageObject();
  });

  it("shows Sort by and Then by comboboxes with a join divider between them", () => {
    po.renderCollectionSortControls();

    expect(
      screen.getByRole("combobox", { name: "Sort by" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Then by" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("fmdCollectionSortJoin")).toBeInTheDocument();
  });

  it("shows compact labels on closed sort triggers", () => {
    po.renderCollectionSortControls({
      primarySort: SortValues.DateAddedOld,
      secondarySort: SortValues.AZArtist,
    });

    expect(screen.getByText("Date Added ↑")).toBeInTheDocument();
    expect(screen.getByText("Artist A–Z")).toBeInTheDocument();
    expect(screen.queryByText("oldest")).not.toBeInTheDocument();
  });
});
