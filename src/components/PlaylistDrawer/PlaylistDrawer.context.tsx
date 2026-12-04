"use client";

import { type ReactNode, useMemo, useState } from "react";
import {
  PlaylistDrawerContext,
  type PlaylistDrawerContextValue,
} from "src/components/PlaylistDrawer/PlaylistDrawer.context.state";

export interface PlaylistDrawerProviderProps {
  activePlaylistId: string | null;
  selectPlaylist: (playlistId: string | null) => void;
  onReleaseClick?: (instanceId: string) => void;
  children: ReactNode;
}

export const PlaylistDrawerProvider = ({
  activePlaylistId,
  selectPlaylist,
  onReleaseClick,
  children,
}: PlaylistDrawerProviderProps) => {
  const [statsPanelOpen, setStatsPanelOpen] = useState(false);
  const [statsPanelPlaylistId, setStatsPanelPlaylistId] =
    useState(activePlaylistId);

  if (activePlaylistId !== statsPanelPlaylistId) {
    setStatsPanelPlaylistId(activePlaylistId);
    setStatsPanelOpen(false);
  }

  const value = useMemo((): PlaylistDrawerContextValue => {
    const base = {
      activePlaylistId,
      selectPlaylist,
      statsPanelOpen,
      setStatsPanelOpen,
    };

    return onReleaseClick ? { ...base, onReleaseClick } : base;
  }, [activePlaylistId, onReleaseClick, selectPlaylist, statsPanelOpen]);

  return (
    <PlaylistDrawerContext.Provider value={value}>
      {children}
    </PlaylistDrawerContext.Provider>
  );
};
