import "server-only";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  getPublicPlaylistForPage,
  getPublicPlaylistMetadataForPage,
} from "src/lib/public-playlist.server";
import { getE2eDemoPublicShareMetadataResolved } from "src/lib/public-share-e2e.server";
import {
  buildPublicSharePageMetadata,
  type PublicSharePageMetadataResolved,
} from "src/lib/public-share-metadata.server";
import type { PublicPlaylistResponse } from "src/types/playlist.types";

export type PublicPlaylistPageLoadResult =
  | {
      kind: "e2e";
      e2eResolved: PublicSharePageMetadataResolved;
    }
  | {
      kind: "full";
      payload: PublicPlaylistResponse;
    }
  | {
      kind: "metadata_only";
      metadata: NonNullable<
        Awaited<ReturnType<typeof getPublicPlaylistMetadataForPage>>
      >;
    }
  | { kind: "not_found" };

const loadPublicPlaylistPageDataUncached = async (
  playlistId: string,
): Promise<PublicPlaylistPageLoadResult> => {
  const e2eResolved = getE2eDemoPublicShareMetadataResolved(
    "playlist",
    playlistId,
  );

  if (e2eResolved !== null) {
    return { kind: "e2e", e2eResolved };
  }

  try {
    const payload = await getPublicPlaylistForPage(playlistId);

    if (payload === null) {
      return { kind: "not_found" };
    }

    return { kind: "full", payload };
  } catch (error) {
    console.error(
      `Failed to load public playlist page data for ${playlistId}:`,
      error,
    );
  }

  try {
    const metadata = await getPublicPlaylistMetadataForPage(playlistId);

    if (metadata === null) {
      return { kind: "not_found" };
    }

    return { kind: "metadata_only", metadata };
  } catch (error) {
    console.error(
      `Failed to load public playlist metadata fallback for ${playlistId}:`,
      error,
    );

    return { kind: "not_found" };
  }
};

export const loadPublicPlaylistPageData = cache(
  loadPublicPlaylistPageDataUncached,
);

export const resolvePublicPlaylistShareMetadataResolved = (
  loaded: PublicPlaylistPageLoadResult,
): PublicSharePageMetadataResolved | null => {
  switch (loaded.kind) {
    case "e2e":
      return loaded.e2eResolved;
    case "full":
      return {
        name: loaded.payload.playlist.name,
        username: loaded.payload.playlist.username,
        itemCount: loaded.payload.tracks.length,
        publicDescription: loaded.payload.playlist.publicDescription,
      };
    case "metadata_only":
      return {
        name: loaded.metadata.playlist.name,
        username: loaded.metadata.playlist.username,
        itemCount: loaded.metadata.trackCount,
        publicDescription: loaded.metadata.playlist.publicDescription,
      };
    case "not_found":
      return null;
    default:
      return null;
  }
};

export const resolvePublicPlaylistPageMetadata = async (
  playlistId: string,
): Promise<Metadata> => {
  const loaded = await loadPublicPlaylistPageData(playlistId);
  const resolved = resolvePublicPlaylistShareMetadataResolved(loaded);

  if (resolved === null) {
    notFound();
  }

  return buildPublicSharePageMetadata({
    kind: "playlist",
    id: playlistId,
    resolved,
  });
};
