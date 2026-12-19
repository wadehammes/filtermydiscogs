import type { AddPlaylistTrackBody } from "src/lib/validation/playlist.schemas";
import type { UserTrackMetadataBody } from "src/lib/validation/userTrack.schemas";

export const toUserTrackMetadataBodyFromAddPlaylistTrack = (
  body: AddPlaylistTrackBody,
): UserTrackMetadataBody => {
  const {
    release_snapshot: _releaseSnapshot,
    youtube_id_user_set: _youtubeIdUserSet,
    ...metadata
  } = body;
  return metadata;
};

export const resolveAddPlaylistTrackYoutubeIdUserSet = (
  body: AddPlaylistTrackBody,
  existingYoutubeIdUserSet: boolean | undefined,
): boolean | undefined => {
  if (body.youtube_id === undefined) {
    return undefined;
  }

  if (body.youtube_id_user_set === true) {
    return true;
  }

  if (existingYoutubeIdUserSet === true) {
    return true;
  }

  return false;
};
