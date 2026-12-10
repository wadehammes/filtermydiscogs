import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ReleasesClientPageObject } from "src/components/ReleasesClient/ReleasesClient.po";
import {
  COLLECTION_PAGE_TITLE,
  COLLECTION_SIDE_PANEL_LABEL,
} from "src/constants/accessibilityLabels.constants";
import {
  type IntersectionObserverMockControls,
  setupIntersectionObserverMock,
} from "src/tests/mocks/mockIntersectionObserver.mock";
import { screen, waitFor } from "test-utils";

let po: ReleasesClientPageObject;
let intersectionObserver: IntersectionObserverMockControls;

describe("ReleasesClient", () => {
  beforeEach(() => {
    intersectionObserver = setupIntersectionObserverMock();
    po = new ReleasesClientPageObject();
  });

  it("shows the desktop crate drawer after releases load", async () => {
    po.renderReleasesClient();

    await waitFor(() => {
      expect(
        document.querySelector("[data-crate-drawer-desktop]"),
      ).toBeVisible();
    });
  });

  it("renders the collection grid after releases load", async () => {
    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId).length).toBeGreaterThan(0);
    });
  });

  it("opens the release modal when a card is activated", async () => {
    const user = userEvent.setup();

    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId).length).toBeGreaterThan(0);
    });

    const openButtons = screen.getAllByRole("button", {
      name: /Open release details for/i,
    });
    await user.click(openButtons[0] as HTMLElement);

    await waitFor(() => {
      expect(screen.getByTestId(po.modalTestId)).toBeInTheDocument();
    });
  });

  it("wires the scroll container to intersection observation", async () => {
    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId).length).toBeGreaterThan(0);
    });

    const scrollRoot = document.querySelector("[data-releases-scroll-root]");
    const sentinel = screen.getByTestId("fmdReleasesLoadingTrigger");

    expect(scrollRoot).not.toBeNull();
    await waitFor(() => {
      expect(intersectionObserver.getLastObserverRoot()).toBe(scrollRoot);
    });
    expect(intersectionObserver.getObservedElements()).toContain(sentinel);
  });

  it("names the collection main landmark and crates sidebar after releases load", async () => {
    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId).length).toBeGreaterThan(0);
    });

    expect(
      screen.getByRole("main", { name: COLLECTION_PAGE_TITLE }),
    ).toHaveAttribute("aria-labelledby", "collection-page-title");
    expect(
      screen.getByRole("heading", { level: 1, name: COLLECTION_PAGE_TITLE }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Your releases" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("complementary", { name: COLLECTION_SIDE_PANEL_LABEL }),
    ).toBeInTheDocument();
  });
});
