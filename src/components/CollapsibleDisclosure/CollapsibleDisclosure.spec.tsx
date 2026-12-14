import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { CollapsibleDisclosurePageObject } from "src/components/CollapsibleDisclosure/CollapsibleDisclosure.po";
import { screen, waitFor } from "test-utils";

let po: CollapsibleDisclosurePageObject;

describe("CollapsibleDisclosure", () => {
  beforeEach(() => {
    po = new CollapsibleDisclosurePageObject();
  });

  it("renders the title as a heading-level trigger and reveals the panel on click", async () => {
    const user = userEvent.setup();

    po.renderCollapsibleDisclosure({
      title: "What is FilterMyDisco.gs?",
      children: "A Discogs companion app.",
    });

    expect(
      screen.getByRole("button", { name: "What is FilterMyDisco.gs?" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("A Discogs companion app.")).not.toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "What is FilterMyDisco.gs?" }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "What is FilterMyDisco.gs?" }),
      ).toHaveAttribute("aria-expanded", "true");
    });
    expect(screen.getByText("A Discogs companion app.")).toBeVisible();
  });
});
