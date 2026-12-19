export const shouldHoldPlaylistPlaybackForCollectionLoad = ({
  usesPublicReleases,
  collectionLoading,
  unresolvedTrackCount,
}: {
  usesPublicReleases: boolean;
  collectionLoading: boolean;
  unresolvedTrackCount: number;
}): boolean =>
  !usesPublicReleases && collectionLoading && unresolvedTrackCount > 0;
