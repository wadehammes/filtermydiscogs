import type { RenderResult } from "@testing-library/react";
import { PlaybackQueueDrawer } from "src/components/PlaybackQueueDrawer/PlaybackQueueDrawer.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import type { ReleasePlaybackState } from "src/types/releasePlaybackContext.types";
import { definedProps } from "src/utils/definedProps";
import { createQueueItem } from "src/utils/playbackQueue";
import { render } from "test-utils";

const defaultRelease = releaseFactory.withDisplayDefaults();

const defaultQueueItem: PlaybackQueueItem = createQueueItem({
  release: defaultRelease,
  trackPosition: "A1",
  trackTitle: "First",
});

const basePlaybackState: Pick<
  ReleasePlaybackState,
  "isQueueBuilding" | "isSimilarQueueLoading" | "queueAutopopulateSource"
> = {
  isQueueBuilding: false,
  isSimilarQueueLoading: false,
  queueAutopopulateSource: null,
};

const playQueueAtIndex = jest.fn();
const removeFromQueue = jest.fn();
const reorderQueue = jest.fn();
const clearQueue = jest.fn();

let mockQueue: PlaybackQueueItem[] = [defaultQueueItem];

jest.mock("src/hooks/useMediaQuery.hook", () => ({
  useMediaQuery: () => false,
}));

jest.mock("src/context/releasePlayback.context", () => ({
  useReleasePlaybackQueue: () => ({
    queue: mockQueue,
    playQueueAtIndex,
    removeFromQueue,
    reorderQueue,
    clearQueue,
  }),
  useReleasePlaybackState: jest.fn(() => basePlaybackState),
}));

const { useReleasePlaybackState } = jest.requireMock(
  "src/context/releasePlayback.context",
) as { useReleasePlaybackState: jest.Mock };

export class PlaybackQueueDrawerPageObject extends BasePageObject {
  public buildingStatusTestId = "fmdPlaybackQueueBuildingStatus";
  public queueListTestId = "fmdPlaybackQueueList";
  public emptyTestId = "fmdPlaybackQueueEmpty";

  public playQueueAtIndex = playQueueAtIndex;
  public removeFromQueue = removeFromQueue;
  public clearQueue = clearQueue;
  public reorderQueue = reorderQueue;
  public mockUseReleasePlaybackState = useReleasePlaybackState;

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.resetQueueMocks();
  }

  resetQueueMocks(queue: PlaybackQueueItem[] = [defaultQueueItem]): void {
    jest.clearAllMocks();
    mockQueue = queue;
    this.mockUseReleasePlaybackState.mockReturnValue(basePlaybackState);
  }

  private playbackQueueDrawerElement(
    overrides: Partial<{
      isOpen: boolean;
      onClose: () => void;
      elevateOverVideo: boolean;
    }> = {},
  ) {
    return (
      <PlaybackQueueDrawer
        isOpen
        onClose={jest.fn()}
        {...definedProps(overrides)}
      />
    );
  }

  renderPlaybackQueueDrawer(
    overrides: Partial<{
      isOpen: boolean;
      onClose: () => void;
      elevateOverVideo: boolean;
    }> = {},
  ): RenderResult {
    return render(this.playbackQueueDrawerElement(overrides));
  }
}
