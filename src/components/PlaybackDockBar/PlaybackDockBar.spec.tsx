import { beforeEach, describe, expect, it } from "@jest/globals";
import { PlaybackDockBarPageObject } from "src/components/PlaybackDockBar/PlaybackDockBar.po";
import { screen } from "test-utils";

let po: PlaybackDockBarPageObject;

describe("PlaybackDockBar", () => {
  beforeEach(() => {
    po = new PlaybackDockBarPageObject();
  });

  it("renders PlaybackDockBar", () => {
    po.renderPlaybackDockBar();

    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
  });

  it("when inFlow, marks the dock for in-scroll layout", () => {
    po.renderPlaybackDockBar({ inFlow: true });

    expect(screen.getByTestId(po.testId)).toHaveAttribute(
      "data-playback-dock-in-flow",
      "true",
    );
  });
});
