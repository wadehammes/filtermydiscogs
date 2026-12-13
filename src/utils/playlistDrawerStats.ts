import type { PlaylistDetail } from "src/types/playlist.types";

export type PlaylistDrawerStatEntryId = "views" | "plays";

export type PlaylistDrawerStatsSnapshot = {
  isPublic: boolean;
  publicViewCount: number;
  publicPlayCount: number;
};

export type PlaylistDrawerStatEntry = {
  id: PlaylistDrawerStatEntryId;
  label: string;
  value: string;
};

export const buildPlaylistDrawerStatsFromDetail = (
  playlist: PlaylistDetail,
): PlaylistDrawerStatsSnapshot => ({
  isPublic: playlist.private === false,
  publicViewCount: playlist.publicViewCount ?? 0,
  publicPlayCount: playlist.publicPlayCount ?? 0,
});

export const listPlaylistDrawerStatEntries = (
  snapshot: PlaylistDrawerStatsSnapshot,
): PlaylistDrawerStatEntry[] => {
  if (!snapshot.isPublic) {
    return [];
  }

  return [
    {
      id: "views",
      label: "Views",
      value: snapshot.publicViewCount.toLocaleString(),
    },
    {
      id: "plays",
      label: "Plays",
      value: snapshot.publicPlayCount.toLocaleString(),
    },
  ];
};

export const listPlaylistDrawerStatEntriesFromDetail = (
  playlist: PlaylistDetail,
): PlaylistDrawerStatEntry[] =>
  listPlaylistDrawerStatEntries(buildPlaylistDrawerStatsFromDetail(playlist));
