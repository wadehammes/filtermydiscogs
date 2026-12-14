import type { RenderResult } from "@testing-library/react";
import type { ReactNode } from "react";
import { PlaybackDockBar } from "src/components/PlaybackDockBar/PlaybackDockBar.component";
import type { ReleaseMiniPlayerPageObject } from "src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.po";
import { ReleasePlaybackProvider } from "src/context/releasePlayback.context";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import { definedProps } from "src/utils/definedProps";
import { render } from "test-utils";

jest.mock("src/api/urls");
jest.mock("src/utils/postYoutubePlayerCommand");

export type PlaybackDockBarRenderProps = {
  inFlow?: boolean;
};

export class PlaybackDockBarPageObject extends BasePageObject {
  public testId = "fmdPlaybackDockBar";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.resetAllMocks();
  }

  private PlaybackDockBarElement(overrides: PlaybackDockBarRenderProps = {}) {
    return (
      <ReleasePlaybackProvider>
        <PlaybackDockBar {...definedProps(overrides)} />
      </ReleasePlaybackProvider>
    );
  }

  renderPlaybackDockBar(
    overrides: PlaybackDockBarRenderProps = {},
  ): RenderResult {
    return render(this.PlaybackDockBarElement(overrides), {
      authInitialState: testAuthenticatedAuthState,
      includeCollectionSync: false,
    });
  }

  rerenderPlaybackDockBar(
    rerender: RenderResult["rerender"],
    overrides: PlaybackDockBarRenderProps = {},
  ): void {
    rerender(this.PlaybackDockBarElement(overrides));
  }

  private playbackProviderWrapper({ children }: { children: ReactNode }) {
    return (
      <TestProviders
        authInitialState={testAuthenticatedAuthState}
        includeCollectionSync={false}
      >
        <ReleasePlaybackProvider>{children}</ReleasePlaybackProvider>
      </TestProviders>
    );
  }

  renderPlaybackDockBarWithStarter(
    miniPlayerPo: ReleaseMiniPlayerPageObject,
  ): RenderResult {
    const PlaybackStarter = miniPlayerPo.PlaybackStarterElement();

    return render(
      <>
        <PlaybackStarter />
        <PlaybackDockBar />
      </>,
      {
        wrapper: ({ children }) => this.playbackProviderWrapper({ children }),
      },
    );
  }
}
