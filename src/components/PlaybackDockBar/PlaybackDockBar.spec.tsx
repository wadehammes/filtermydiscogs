import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PlaybackDockBarPageObject } from "src/components/PlaybackDockBar/PlaybackDockBar.po";
import { ReleaseMiniPlayerPageObject } from "src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.po";
import { act, screen, waitFor } from "test-utils";

let po: PlaybackDockBarPageObject;
let miniPlayerPo: ReleaseMiniPlayerPageObject;

const mockLayoutRect = {
  width: 240,
  height: 48,
  top: 0,
  left: 0,
  right: 240,
  bottom: 48,
  x: 0,
  y: 0,
  toJSON: () => {},
} as DOMRect;

describe("PlaybackDockBar", () => {
  beforeEach(() => {
    po = new PlaybackDockBarPageObject();
    miniPlayerPo = new ReleaseMiniPlayerPageObject();
    jest
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(mockLayoutRect);
  });

  it("when playback starts, exposes the global playback dock marker", async () => {
    const user = userEvent.setup();
    po.renderPlaybackDockBarWithStarter(miniPlayerPo);

    const dock = screen.getByTestId(po.testId);
    expect(dock).not.toHaveAttribute("data-global-playback-dock");

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Start playback" }));
    });

    await waitFor(() => {
      expect(miniPlayerPo.mockApi.discogsRelease).toHaveBeenCalled();
    });

    expect(dock).toHaveAttribute("data-global-playback-dock", "true");
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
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
