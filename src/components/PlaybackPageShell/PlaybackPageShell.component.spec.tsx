import { beforeEach, describe, expect, it } from "@jest/globals";
import { PlaybackPageShellPageObject } from "src/components/PlaybackPageShell/PlaybackPageShell.component.po";
import { COLLECTION_FILTERS_NAV_LABEL } from "src/constants/accessibilityLabels.constants";
import { screen } from "test-utils";

let po: PlaybackPageShellPageObject;

describe("PlaybackPageShell", () => {
  beforeEach(() => {
    po = new PlaybackPageShellPageObject();
  });

  it("renders semantic header and filters navigation regions", () => {
    po.renderPlaybackPageShell({
      header: (
        <header>
          <h1>Collection</h1>
        </header>
      ),
      subheader: <div>Filters</div>,
    });

    expect(screen.getByRole("banner")).toHaveTextContent("Collection");
    expect(
      screen.getByRole("navigation", { name: COLLECTION_FILTERS_NAV_LABEL }),
    ).toHaveTextContent("Filters");
    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
  });

  it("omits header and filters landmarks when slots are not provided", () => {
    po.renderPlaybackPageShell({ children: <p>Page body</p> });

    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.getByText("Page body")).toBeInTheDocument();
  });
});
