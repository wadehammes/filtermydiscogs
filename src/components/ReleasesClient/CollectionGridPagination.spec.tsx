import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { CollectionGridPagination } from "src/components/ReleasesClient/CollectionGridPagination.component";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { render, screen, waitFor } from "test-utils";

const paginationProps = {
  pageIndex: 1,
  pageCount: 5,
  pageSize: 50,
  totalCount: 220,
  canGoPrev: true,
  canGoNext: true,
  onPrevPage: () => {},
  onNextPage: () => {},
};

describe("CollectionGridPagination", () => {
  beforeEach(() => {
    setupMockMatchMedia({ desktop: true });
  });

  it("invokes onGoToPage when a desktop page number is activated", async () => {
    const user = userEvent.setup();
    const onGoToPage = jest.fn();

    render(
      <CollectionGridPagination {...paginationProps} onGoToPage={onGoToPage} />,
    );

    expect(screen.getByText("Showing 51–100 of 220")).toBeInTheDocument();

    expect(screen.getByTestId("fmdCollectionGridPagination")).toHaveAttribute(
      "data-layout",
      "wide",
    );

    await user.click(screen.getByTestId("fmdCollectionGridPaginationPage-4"));

    expect(onGoToPage).toHaveBeenCalledWith(3);
  });

  it("renders a presentation header toolbar without a nav landmark", () => {
    setupMockMatchMedia({ desktop: true });

    render(
      <CollectionGridPagination
        {...paginationProps}
        placement="header"
        presentation
        onGoToPage={() => {}}
      />,
    );

    const root = screen.getByTestId("fmdCollectionGridPagination");
    expect(root.tagName).toBe("DIV");
    expect(root).not.toHaveAttribute("aria-label");
  });

  it("shows compact prev and page controls in the mobile footer", () => {
    setupMockMatchMedia({ desktop: false });

    render(
      <CollectionGridPagination {...paginationProps} onGoToPage={() => {}} />,
    );

    const root = screen.getByTestId("fmdCollectionGridPagination");
    expect(root.tagName).toBe("NAV");
    expect(screen.getByText("Showing 51–100 of 220")).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdCollectionGridPaginationPrev"),
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("fmdCollectionGridPaginationCompactPage"),
    ).toHaveTextContent("2 of 5");
  });

  it("jumps to a page from the compact page menu", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onGoToPage = jest.fn();

    render(
      <CollectionGridPagination {...paginationProps} onGoToPage={onGoToPage} />,
    );

    await user.click(
      screen.getByRole("button", { name: "2 of 5, choose page" }),
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("fmdCollectionGridPaginationPageMenu"),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("menuitem", { name: "Page 4" }));

    expect(onGoToPage).toHaveBeenCalledWith(3);
  });

  it("shows the compact page label on narrow viewports", () => {
    setupMockMatchMedia({ desktop: false });

    render(
      <CollectionGridPagination
        {...paginationProps}
        placement="header"
        onGoToPage={() => {}}
      />,
    );

    expect(screen.getByTestId("fmdCollectionGridPagination")).toHaveAttribute(
      "data-layout",
      "compact",
    );
    expect(
      screen.getByTestId("fmdCollectionGridPaginationCompactPage"),
    ).toHaveTextContent("2 of 5");
  });
});
