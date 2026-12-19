import { describe, expect, it } from "@jest/globals";
import { trackMetadataBodyFactory } from "src/tests/factories/TrackMetadataBody.factory";
import { resolveAddPlaylistTrackYoutubeIdUserSet } from "src/utils/addPlaylistTrackBody";

describe("resolveAddPlaylistTrackYoutubeIdUserSet", () => {
  it("returns undefined when youtube_id is omitted", () => {
    const body = trackMetadataBodyFactory.opening({ youtube_id: undefined });

    expect(
      resolveAddPlaylistTrackYoutubeIdUserSet(body, undefined),
    ).toBeUndefined();
  });

  it("returns true when the body marks a user-set youtube id", () => {
    const body = {
      ...trackMetadataBodyFactory.opening({ youtube_id: "dQw4w9WgXcQ" }),
      youtube_id_user_set: true as const,
    };

    expect(resolveAddPlaylistTrackYoutubeIdUserSet(body, false)).toBe(true);
  });

  it("returns true when the existing row is already user-set", () => {
    const body = trackMetadataBodyFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
    });

    expect(resolveAddPlaylistTrackYoutubeIdUserSet(body, true)).toBe(true);
  });

  it("returns false for a new auto-synced youtube id", () => {
    const body = trackMetadataBodyFactory.opening({
      youtube_id: "e2eNorm0001",
    });

    expect(resolveAddPlaylistTrackYoutubeIdUserSet(body, false)).toBe(false);
  });
});
