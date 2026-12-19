import type { RenderResult } from "@testing-library/react";
import { OverlayStack } from "src/components/OverlayStack/OverlayStack.component";
import {
  PlaylistDrawerTrackRowMenu,
  type PlaylistDrawerTrackRowMenuProps,
} from "src/components/PlaylistDrawerTrackRowMenu/PlaylistDrawerTrackRowMenu.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { render } from "test-utils";

export type PlaylistDrawerTrackRowMenuRenderProps =
  Partial<PlaylistDrawerTrackRowMenuProps>;

const defaultProps: PlaylistDrawerTrackRowMenuProps = {
  trackLabel: "A1 - Opening",
  hasSavedYoutubeId: true,
  onEditYoutube: () => undefined,
  onRemove: () => undefined,
};

export class PlaylistDrawerTrackRowMenuPageObject extends BasePageObject {
  public testId = "fmdPlaylistDrawerTrackRowMenu";
  public menuPanelTestId = "fmdPlaylistDrawerTrackRowMenuPanel";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.clearAllMocks();
  }

  renderPlaylistDrawerTrackRowMenu(
    overrides: PlaylistDrawerTrackRowMenuRenderProps = {},
  ): RenderResult {
    return render(
      <OverlayStack>
        <PlaylistDrawerTrackRowMenu {...defaultProps} {...overrides} />
      </OverlayStack>,
    );
  }
}
