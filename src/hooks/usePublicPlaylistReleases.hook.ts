"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useHydrateDiscogsReleaseDetails } from "src/hooks/useHydrateDiscogsReleaseDetails.hook";
import type { DiscogsRelease } from "src/types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import {
  collectUniquePlaylistDiscogsReleaseIdsNeedingArtHydration,
  mergePlaylistReleaseWithDiscogsDetail,
  resolveDiscogsReleaseIdForPlaylistTrack,
} from "src/utils/discogsReleaseArt";
import {
  EMPTY_DISCOGS_RELEASE_DETAIL_MAP,
  seedDiscogsReleaseDetailCacheFromPlaylistReleases,
} from "src/utils/discogsReleaseBatchCache";
import { buildPlaylistTrackDurationByTrackKey } from "src/utils/playlistTrackDisplay";

export const usePublicPlaylistReleases = ({
  tracks,
  apiReleases,
}: {
  tracks: PlaylistTrackRow[];
  apiReleases: DiscogsRelease[];
}) => {
  const queryClient = useQueryClient();

  const apiReleaseByInstanceId = useMemo(() => {
    const map = new Map<string, DiscogsRelease>();
    for (const release of apiReleases) {
      map.set(String(release.instance_id), release);
    }
    return map;
  }, [apiReleases]);

  useMemo(() => {
    seedDiscogsReleaseDetailCacheFromPlaylistReleases(queryClient, apiReleases);
    return null;
  }, [apiReleases, queryClient]);

  const uniqueDiscogsReleaseIds = useMemo(
    () =>
      collectUniquePlaylistDiscogsReleaseIdsNeedingArtHydration(
        tracks,
        apiReleaseByInstanceId,
      ),
    [apiReleaseByInstanceId, tracks],
  );

  const { data: hydratedReleaseDetails = EMPTY_DISCOGS_RELEASE_DETAIL_MAP } =
    useHydrateDiscogsReleaseDetails({
      releaseIds: uniqueDiscogsReleaseIds,
      enabled: uniqueDiscogsReleaseIds.length > 0,
    });

  const releaseByInstanceId = useMemo(() => {
    const map = new Map(apiReleaseByInstanceId);

    for (const track of tracks) {
      const instanceId = String(track.instance_id);
      const apiRelease = map.get(instanceId);
      const discogsId = resolveDiscogsReleaseIdForPlaylistTrack(
        track,
        apiRelease,
      );

      if (discogsId === null) {
        continue;
      }

      const detail = hydratedReleaseDetails.get(String(discogsId));

      if (!detail) {
        continue;
      }

      map.set(
        instanceId,
        mergePlaylistReleaseWithDiscogsDetail(apiRelease, detail, track),
      );
    }

    return map;
  }, [apiReleaseByInstanceId, hydratedReleaseDetails, tracks]);

  const releases = useMemo(() => {
    const seen = new Set<string>();
    const ordered: DiscogsRelease[] = [];

    for (const release of apiReleases) {
      const instanceId = String(release.instance_id);

      if (seen.has(instanceId)) {
        continue;
      }

      seen.add(instanceId);
      ordered.push(releaseByInstanceId.get(instanceId) ?? release);
    }

    for (const track of tracks) {
      const instanceId = String(track.instance_id);

      if (seen.has(instanceId)) {
        continue;
      }

      const release = releaseByInstanceId.get(instanceId);

      if (release) {
        seen.add(instanceId);
        ordered.push(release);
      }
    }

    return ordered;
  }, [apiReleases, releaseByInstanceId, tracks]);

  const trackDurationByTrackKey = useMemo(
    () =>
      buildPlaylistTrackDurationByTrackKey(
        tracks,
        apiReleaseByInstanceId,
        hydratedReleaseDetails,
      ),
    [apiReleaseByInstanceId, hydratedReleaseDetails, tracks],
  );

  return { releases, releaseByInstanceId, trackDurationByTrackKey };
};
