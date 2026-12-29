import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ReleasesClientPageObject } from "src/components/ReleasesClient/ReleasesClient.po";
import {
  COLLECTION_PAGE_TITLE,
  COLLECTION_SIDE_PANEL_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { COLLECTION_RELEASE_COUNT_STATUS_TEST_ID } from "src/constants/collectionGridPagination.constants";
import { screen, waitFor } from "test-utils";

let po: ReleasesClientPageObject;

describe("ReleasesClient", () => {
  beforeEach(() => {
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

  it("renders grid pagination when more than one page of releases is available", async () => {
    po.mockCollectionWithReleaseCount(75);
    po.renderReleasesClient();

    await waitFor(() => {
      expect(
        screen.getAllByTestId("fmdCollectionGridPagination").length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("keeps the collection toolbar visible in random view on desktop", async () => {
    const user = userEvent.setup();

    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId).length).toBeGreaterThan(0);
    });

    await user.click(screen.getByRole("button", { name: "Random" }));

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId)).toHaveLength(1);
    });

    const releaseCountStatus = screen.getByTestId(
      COLLECTION_RELEASE_COUNT_STATUS_TEST_ID,
    );
    expect(releaseCountStatus).toHaveTextContent("Showing 1 of 2 releases");
    expect(releaseCountStatus).not.toHaveAttribute("aria-label");
    expect(screen.getByRole("button", { name: "Random" })).toBeInTheDocument();
  });

  it("hides the collection toolbar in random view on tablet viewports", async () => {
    const user = userEvent.setup();

    po.useTabletViewport();
    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId).length).toBeGreaterThan(0);
    });

    await user.click(
      screen.getByRole("button", { name: "Show a random release" }),
    );

    await waitFor(() => {
      expect(screen.getAllByTestId(po.cardTestId)).toHaveLength(1);
    });

    expect(
      screen.queryByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID),
    ).not.toBeInTheDocument();
  });

  it("hides the collection toolbar in random view on compact viewports", async () => {
    const user = userEvent.setup();

    po.useCompactViewport();
    po.renderReleasesClient();

    await waitFor(() => {
      expect(screen.getAllByTestId(po.mobileCardTestId).length).toBeGreaterThan(
        0,
      );
    });

    await user.click(
      screen.getByRole("button", { name: "Show a random release" }),
    );

    await waitFor(() => {
      expect(screen.getAllByTestId(po.mobileCardTestId)).toHaveLength(1);
    });

    expect(
      screen.queryByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID),
    ).not.toBeInTheDocument();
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
