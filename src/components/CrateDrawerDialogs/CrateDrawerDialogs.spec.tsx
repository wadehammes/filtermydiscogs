import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  crateDrawerMockApi,
  setupCrateDrawerApiMocks,
} from "src/components/CrateDrawer/CrateDrawerApi.po";
import { renderCrateDrawerTree } from "src/components/CrateDrawer/crateDrawerTestRender";
import { CrateDrawerFooter } from "src/components/CrateDrawerFooter/CrateDrawerFooter.component";
import { CrateDrawerReleasesPageObject } from "src/components/CrateDrawerReleases/CrateDrawerReleases.po";
import { screen, waitFor } from "test-utils";

let releasesPo: CrateDrawerReleasesPageObject;

describe("CrateDrawerDialogs", () => {
  beforeEach(() => {
    setupCrateDrawerApiMocks();
    releasesPo = new CrateDrawerReleasesPageObject();
  });

  it("opens the empty crate confirm dialog from the footer More menu", async () => {
    releasesPo.mockPartiallyPackedCrate();

    const user = userEvent.setup({ pointerEventsCheck: 0 });

    renderCrateDrawerTree(<CrateDrawerFooter />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^more$/i })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: /^more$/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: /^empty$/i }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("menuitem", { name: /^empty$/i }));

    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainOneByRole("heading", { name: "Empty Crate" });
    expect(dialog).toContainOneByText(/remove all 2 releases from/i);
  });

  it("opens the clear packed marks dialog from the packing toolbar", async () => {
    releasesPo.mockPartiallyPackedCrate();

    const user = userEvent.setup();

    releasesPo.renderCrateDrawerReleases();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /clear all packed items/i }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /clear all packed items/i }),
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainOneByRole("heading", {
      name: "Clear packed marks",
    });
    expect(dialog).toContainOneByText(/releases stay in the crate/i);
  });

  it("clears packed marks when confirmed", async () => {
    releasesPo.mockPartiallyPackedCrate();
    releasesPo.mockClearAllPackedSuccess();

    const user = userEvent.setup();

    releasesPo.renderCrateDrawerReleases();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /clear all packed items/i }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /clear all packed items/i }),
    );
    await user.click(screen.getByRole("button", { name: /^clear marks$/i }));

    await waitFor(() => {
      expect(crateDrawerMockApi.clearAllPackedInCrate).toHaveBeenCalledWith(
        "crate-1",
      );
    });
  });

  it("closes the clear packed marks dialog without clearing when canceled", async () => {
    releasesPo.mockPartiallyPackedCrate();

    const user = userEvent.setup();

    releasesPo.renderCrateDrawerReleases();

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /clear all packed items/i }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /clear all packed items/i }),
    );
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));

    expect(document.body).not.toContainAnyByRole("dialog");
    expect(crateDrawerMockApi.clearAllPackedInCrate).not.toHaveBeenCalled();
  });
});
