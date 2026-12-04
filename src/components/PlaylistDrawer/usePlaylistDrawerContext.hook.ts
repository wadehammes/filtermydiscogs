"use client";

import { useContext } from "react";
import { PlaylistDrawerContext } from "src/components/PlaylistDrawer/PlaylistDrawer.context.state";

export const usePlaylistDrawerContext = () => {
  const context = useContext(PlaylistDrawerContext);

  if (context === undefined) {
    throw new Error(
      "usePlaylistDrawerContext must be used within PlaylistDrawerProvider",
    );
  }

  return context;
};
