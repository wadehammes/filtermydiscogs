import { beforeEach, describe, expect, it } from "@jest/globals";
import { PlaybackDockBarPageObject } from "src/components/PlaybackDockBar/PlaybackDockBar.po";
import { screen } from "test-utils";

let po: PlaybackDockBarPageObject;

describe("PlaybackDockBar", () => {
  beforeEach(() => {
    po = new PlaybackDockBarPageObject();
  });

  it.each([
    [false, undefined],
    [true, "true"],
  ] as const)(
    "when inFlow is %s, sets in-scroll dock data attribute",
    (inFlow, expected) => {
      po.renderPlaybackDockBar({ inFlow });

      const root = screen.getByTestId(po.testId);
      if (expected) {
        expect(root).toHaveAttribute("data-playback-dock-in-flow", expected);
      } else {
        expect(root).not.toHaveAttribute("data-playback-dock-in-flow");
      }
    },
  );
});
