import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ReleaseSimilarSidebarPageObject } from "src/components/ReleaseSimilarSidebar/ReleaseSimilarSidebar.po";
import {
  RELEASE_SIMILAR_SIDEBAR_EMPTY_MESSAGE,
  RELEASE_SIMILAR_SIDEBAR_TITLE,
} from "src/constants/releaseSimilarSidebar.constants";
import { screen } from "test-utils";

let po: ReleaseSimilarSidebarPageObject;

describe("ReleaseSimilarSidebar", () => {
  beforeEach(() => {
    po = new ReleaseSimilarSidebarPageObject();
  });

  it("renders the similar sidebar root and pool count", () => {
    po.renderReleaseSimilarSidebar({ similarPageCount: 1 });
    expect(screen.getByText(RELEASE_SIMILAR_SIDEBAR_TITLE)).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarCount"),
    ).toHaveTextContent("12 similar");
  });

  it("when pagination handlers are passed, shows page navigation with chevrons", async () => {
    const user = userEvent.setup();
    po.renderReleaseSimilarSidebar();

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarCount"),
    ).toHaveTextContent("12 similar");
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarPage"),
    ).toHaveTextContent("2 of 3");

    await user.click(
      screen.getByRole("button", { name: "Next similar releases page" }),
    );

    expect(po.onSimilarPageNext).toHaveBeenCalledTimes(1);
  });

  it("when scoring settles with no matches, shows the empty message", () => {
    po.renderReleaseSimilarSidebar({
      similarReleases: [],
      totalSimilarMatchCount: 0,
      similarPageCount: 0,
      isLoading: false,
      showSimilarEmpty: true,
    });

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarEmpty"),
    ).toHaveTextContent(RELEASE_SIMILAR_SIDEBAR_EMPTY_MESSAGE);
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarCount"),
    ).toHaveTextContent("0 similar");
  });

  it("when there are no rows and empty is not settled, keeps the loading state", () => {
    po.renderReleaseSimilarSidebar({
      similarReleases: [],
      totalSimilarMatchCount: 0,
      isLoading: false,
      showSimilarEmpty: false,
    });

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarLoading"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarSkeleton"),
    ).toHaveAttribute("aria-busy", "true");
    expect(
      screen.queryByTestId("fmdReleaseSimilarSidebarEmpty"),
    ).not.toBeInTheDocument();
  });

  it("when loading, shows the similar loading state", () => {
    po.renderReleaseSimilarSidebar({
      similarReleases: [],
      totalSimilarMatchCount: 0,
      isLoading: true,
      showSimilarEmpty: false,
    });

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarSkeleton"),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("when loading with a visible batch, keeps the header chrome and shows the loading shell", () => {
    po.renderReleaseSimilarSidebar({ isLoading: true });

    expect(screen.getByText(RELEASE_SIMILAR_SIDEBAR_TITLE)).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarPage"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarSkeleton"),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("when loading with a known pool count but no visible batch, shows the loader", () => {
    po.renderReleaseSimilarSidebar({
      similarReleases: [],
      totalSimilarMatchCount: 12,
      similarPageCount: 3,
      isLoading: true,
      showSimilarEmpty: false,
    });

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarCount"),
    ).toHaveTextContent("12 similar");
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarPage"),
    ).toHaveTextContent("2 of 3");
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarSkeleton"),
    ).toHaveAttribute("aria-busy", "true");
  });
});
