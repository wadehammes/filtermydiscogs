import type { RenderResult } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { PlaybackPageShell } from "src/components/PlaybackPageShell/PlaybackPageShell.component";
import { BasePageObject } from "src/tests/BasePageObject.po";
import { render } from "test-utils";

jest.mock("src/context/releasePlayback.context", () => ({
  useIsMiniPlayerVisible: () => false,
}));

jest.mock("src/hooks/useMediaQuery.hook", () => ({
  useMediaQuery: () => false,
}));

jest.mock("src/hooks/usePlaybackDockMobileInScroll.hook", () => ({
  usePlaybackDockMobileInScroll: () => undefined,
}));

export type PlaybackPageShellRenderProps = {
  children?: ReactNode;
  header?: ReactNode;
  subheader?: ReactNode;
};

export class PlaybackPageShellPageObject extends BasePageObject {
  readonly testId = "fmdPlaybackPageShell";

  private playbackPageShellElement(
    overrides: PlaybackPageShellRenderProps = {},
  ): ReactElement {
    const {
      children = <div data-testid="fmdPlaybackPageShellBody" />,
      header,
      subheader,
    } = overrides;

    return (
      <PlaybackPageShell header={header} subheader={subheader}>
        {children}
      </PlaybackPageShell>
    );
  }

  renderPlaybackPageShell(
    overrides: PlaybackPageShellRenderProps = {},
  ): RenderResult {
    return render(this.playbackPageShellElement(overrides));
  }
}
