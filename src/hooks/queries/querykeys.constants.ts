export const AuthQueryKeys = {
  all: () => ["auth"] as const,
};

export const BuildVersionQueryKeys = {
  all: () => ["buildVersion"] as const,
};

export const DiscogsCollectionQueryKeys = {
  all: () => ["discogsCollection"] as const,
  byUsername: (username: string) =>
    [...DiscogsCollectionQueryKeys.all(), username] as const,
};

export const CollectionFieldsQueryKeys = {
  all: () => ["collectionFields"] as const,
  byUsername: (username: string) =>
    [...CollectionFieldsQueryKeys.all(), username] as const,
};

export const CollectionValueQueryKeys = {
  byUsername: (username: string | null) =>
    ["collectionValue", username] as const,
};

export const DiscogsReleaseQueryKeys = {
  byId: (releaseId: string, publicShare = false) =>
    publicShare
      ? (["discogsRelease", releaseId, "publicShare"] as const)
      : (["discogsRelease", releaseId] as const),
};

export const DiscogsReleaseBatchQueryKeys = {
  hydration: (releaseIds: readonly string[]) =>
    ["discogsReleaseBatchHydration", ...releaseIds] as const,
};

export const CratesQueryKeys = {
  all: () => ["crates"] as const,
  byUserId: (userId: string | number | null) =>
    [...CratesQueryKeys.all(), userId] as const,
};

export const CrateQueryKeys = {
  all: () => ["crate"] as const,
  byUserId: (userId: string | number | null) =>
    [...CrateQueryKeys.all(), userId] as const,
  byUserAndId: (userId: string | number | null, crateId: string | null) =>
    [...CrateQueryKeys.byUserId(userId), crateId] as const,
};

export const ReleaseCrateMembershipQueryKeys = {
  all: () => ["releaseCrateMembership"] as const,
  byUserAndInstance: (
    userId: string | number | null,
    instanceId: string | number | null,
  ) =>
    [
      ...ReleaseCrateMembershipQueryKeys.all(),
      userId,
      String(instanceId),
    ] as const,
};

export const PublicCrateQueryKeys = {
  byId: (crateId: string | null) => ["publicCrate", crateId] as const,
};

export const PublicPlaylistQueryKeys = {
  byId: (playlistId: string | null) => ["publicPlaylist", playlistId] as const,
};

export const MostCratedQueryKeys = {
  list: (limit: number) => ["mostCrated", limit] as const,
};

export const TopUserTracksQueryKeys = {
  all: () => ["topUserTracks"] as const,
  list: (limit: number) => [...TopUserTracksQueryKeys.all(), limit] as const,
};

export const PlaylistsQueryKeys = {
  all: () => ["playlists"] as const,
  byUserId: (userId: string | number | null) =>
    [...PlaylistsQueryKeys.all(), userId] as const,
  byUserIdAndTrackKey: (
    userId: string | number | null,
    trackKey: string | null,
  ) => [...PlaylistsQueryKeys.byUserId(userId), trackKey] as const,
};

export const PlaylistQueryKeys = {
  all: () => ["playlist"] as const,
  byUserAndId: (userId: string | number | null, playlistId: string | null) =>
    [...PlaylistQueryKeys.all(), userId, playlistId] as const,
};

export const AdminPulseQueryKeys = {
  all: () => ["adminPulse"] as const,
};

export const AdminStatsQueryKeys = {
  all: () => ["adminStats"] as const,
};

export const AdminUserLookupQueryKeys = {
  all: () => ["adminUserLookup"] as const,
  byUsername: (username: string | null) =>
    [...AdminUserLookupQueryKeys.all(), username] as const,
};

export const AdminWelcomeEmailPendingQueryKeys = {
  all: () => ["adminWelcomeEmailPending"] as const,
};

export const UserPreferencesQueryKeys = {
  all: () => ["userPreferences"] as const,
  byUserId: (userId: string | number | null) =>
    [...UserPreferencesQueryKeys.all(), userId] as const,
};

export const UserContactQueryKeys = {
  all: () => ["userContact"] as const,
  byUserId: (userId: string | number | null) =>
    [...UserContactQueryKeys.all(), userId] as const,
};

export const YoutubeOembedQueryKeys = {
  all: () => ["youtubeOembed"] as const,
  byVideoId: (videoId: string) =>
    [...YoutubeOembedQueryKeys.all(), videoId] as const,
};

export const TrackStatsQueryKeys = {
  all: () => ["trackStats"] as const,
  byUserId: (userId: string | number | null) =>
    [...TrackStatsQueryKeys.all(), userId] as const,
  byUserAndKeys: (userId: string | number | null, keysSignature: string) =>
    [...TrackStatsQueryKeys.byUserId(userId), keysSignature] as const,
};
