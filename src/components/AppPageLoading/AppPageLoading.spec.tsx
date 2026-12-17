import { describe, expect, it } from "@jest/globals";
import { render, screen } from "test-utils";
import { AppPageLoading } from "./AppPageLoading.component";

jest.mock(
  "src/components/PlaybackPageShell/CollectionPlaybackPageShell.component",
  () => ({
    CollectionPlaybackPageShell: ({
      children,
    }: {
      children: React.ReactNode;
    }) => <div data-testid="collection-playback-page-shell">{children}</div>,
  }),
);

describe("AppPageLoading", () => {
  it("renders skeleton children without an inline status bar", () => {
    render(
      <AppPageLoading currentPage="dashboard" loadedCount={400}>
        <div data-testid="skeleton" />
      </AppPageLoading>,
    );

    expect(screen.getByTestId("skeleton")).toBeInTheDocument();
    expect(screen.queryByTestId("fmdPageLoader")).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Loading releases… 400 releases loaded",
      }),
    ).toBeInTheDocument();
  });

  it("shows default message without loaded count", () => {
    render(<AppPageLoading currentPage="mosaic" />);

    expect(screen.getByTestId("fmdPageLoader")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Loading mosaic..." }),
    ).toBeInTheDocument();
  });

  it("exposes a main landmark and page heading while loading", () => {
    render(<AppPageLoading currentPage="settings" hideFilters />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Loading settings..." }),
    ).toBeInTheDocument();
  });
});
