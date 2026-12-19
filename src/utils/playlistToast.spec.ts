import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { formatPlaylistSkippedNotInCollectionToast } from "src/constants/playlistPlaybackCopy.constants";
import {
  showPlaylistSkippedNotInCollectionToast,
  showPlaylistTrackAddedToast,
  showPlaylistTrackRemovedToast,
  showPlaylistTracksAddedToast,
} from "src/utils/playlistToast";
import { toast } from "src/utils/toast";

describe("playlistToast", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("when a track is added, shows a success toast without queue position options", () => {
    const successSpy = jest
      .spyOn(toast, "success")
      .mockImplementation(() => "toast-id");

    showPlaylistTrackAddedToast("Deep Cuts");

    expect(successSpy).toHaveBeenCalledWith("Added to Deep Cuts");
    expect(successSpy).toHaveBeenCalledTimes(1);
  });

  it("when a track is removed, shows a success toast without queue position options", () => {
    const successSpy = jest
      .spyOn(toast, "success")
      .mockImplementation(() => "toast-id");

    showPlaylistTrackRemovedToast("Weekend Set");

    expect(successSpy).toHaveBeenCalledWith("Removed from Weekend Set");
  });

  it("when one track was skipped, shows singular skip copy", () => {
    const errorSpy = jest
      .spyOn(toast, "error")
      .mockImplementation(() => "toast-id");

    showPlaylistSkippedNotInCollectionToast(1);

    expect(errorSpy).toHaveBeenCalledWith(
      formatPlaylistSkippedNotInCollectionToast(1),
    );
  });

  it("when tracks were skipped, shows the formatted error toast without queue position options", () => {
    const errorSpy = jest
      .spyOn(toast, "error")
      .mockImplementation(() => "toast-id");

    showPlaylistSkippedNotInCollectionToast(2);

    expect(errorSpy).toHaveBeenCalledWith(
      formatPlaylistSkippedNotInCollectionToast(2),
    );
  });

  it("when multiple tracks are added, shows singular or plural success copy", () => {
    const successSpy = jest
      .spyOn(toast, "success")
      .mockImplementation(() => "toast-id");

    showPlaylistTracksAddedToast(1, "Mix");
    showPlaylistTracksAddedToast(3, "Mix");

    expect(successSpy).toHaveBeenNthCalledWith(1, "Added 1 track to Mix");
    expect(successSpy).toHaveBeenNthCalledWith(2, "Added 3 tracks to Mix");
  });
});
