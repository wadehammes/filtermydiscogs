import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  showPersistentQueueAreaErrorToast,
  showPlaybackQueueAllQueuedToast,
  showPlaybackQueueFetchErrorToast,
  showPlaybackQueueNoTracksToast,
  showPlaybackQueueRemovedToast,
  showPlaybackQueueSuccessToast,
  showSimilarQueueTailToast,
} from "src/utils/playbackQueueToast";
import { toast } from "src/utils/toast";

jest.mock("src/utils/toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockToastSuccess = jest.mocked(toast.success);
const mockToastError = jest.mocked(toast.error);

describe("playbackQueueToast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("showPlaybackQueueSuccessToast pluralizes added track copy", () => {
    showPlaybackQueueSuccessToast(2);

    expect(mockToastSuccess).toHaveBeenCalledWith("Added 2 tracks to queue");
  });

  it("showPlaybackQueueSuccessToast uses singular copy for one track", () => {
    showPlaybackQueueSuccessToast(1);

    expect(mockToastSuccess).toHaveBeenCalledWith("Added 1 track to queue");
  });

  it("showPlaybackQueueRemovedToast shows a success toast for multiple removed tracks", () => {
    showPlaybackQueueRemovedToast(2);

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Removed 2 tracks from queue",
    );
  });

  it("showPlaybackQueueRemovedToast uses singular copy for one track", () => {
    showPlaybackQueueRemovedToast(1);

    expect(mockToastSuccess).toHaveBeenCalledWith("Removed 1 track from queue");
  });

  it("showPlaybackQueueNoTracksToast shows an error toast", () => {
    showPlaybackQueueNoTracksToast();

    expect(mockToastError).toHaveBeenCalledWith("No playable tracks to queue");
  });

  it("showPlaybackQueueAllQueuedToast shows an error toast", () => {
    showPlaybackQueueAllQueuedToast();

    expect(mockToastError).toHaveBeenCalledWith(
      "All playable tracks are already in the queue",
    );
  });

  it("showPlaybackQueueFetchErrorToast shows an error toast", () => {
    showPlaybackQueueFetchErrorToast();

    expect(mockToastError).toHaveBeenCalledWith(
      "Could not load release details",
    );
  });

  it("showSimilarQueueTailToast shows a success toast when a similar tail track is appended", () => {
    showSimilarQueueTailToast();

    expect(mockToastSuccess).toHaveBeenCalledWith(
      "Added a related track from your collection to Up next.",
    );
  });

  it("showPersistentQueueAreaErrorToast shows a persistent error toast with a stable id", () => {
    showPersistentQueueAreaErrorToast({
      id: "test-persistent-error",
      title: "Upstream unavailable",
      description: "Try again later",
    });

    expect(mockToastError).toHaveBeenCalledWith(
      "Upstream unavailable",
      expect.objectContaining({
        id: "test-persistent-error",
        duration: Number.POSITIVE_INFINITY,
        showClose: true,
        description: "Try again later",
      }),
    );
  });

  it("showPersistentQueueAreaErrorToast forwards headerAction when provided", () => {
    const headerAction = "help-trigger";

    showPersistentQueueAreaErrorToast({
      id: "skip-toast",
      title: "Skipped unavailable track",
      description: "details",
      headerAction,
    });

    expect(mockToastError).toHaveBeenCalledWith(
      "Skipped unavailable track",
      expect.objectContaining({ headerAction }),
    );
  });
});
