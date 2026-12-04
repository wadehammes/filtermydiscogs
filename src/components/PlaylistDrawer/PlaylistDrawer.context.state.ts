"use client";

import { createContext, type Dispatch, type SetStateAction } from "react";

export type PlaylistDrawerContextValue = {
  activePlaylistId: string | null;
  selectPlaylist: (playlistId: string | null) => void;
  onReleaseClick?: (instanceId: string) => void;
  statsPanelOpen: boolean;
  setStatsPanelOpen: Dispatch<SetStateAction<boolean>>;
};

export const PlaylistDrawerContext = createContext<
  PlaylistDrawerContextValue | undefined
>(undefined);
