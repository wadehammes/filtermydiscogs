export const PLAYLIST_TRACK_VOTE_UP = 1 as const;
export const PLAYLIST_TRACK_VOTE_DOWN = -1 as const;

export type PlaylistTrackVoteDirection =
  typeof PLAYLIST_TRACK_VOTE_UP | typeof PLAYLIST_TRACK_VOTE_DOWN;

export const PUBLIC_PLAYLIST_VOTER_COOKIE_NAME = "fmd_plvv";

export const PUBLIC_PLAYLIST_VOTER_COOKIE_MAX_AGE_SEC = 365 * 24 * 60 * 60;
