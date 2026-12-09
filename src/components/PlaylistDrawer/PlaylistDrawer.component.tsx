"use client";

import { type ReactNode, useCallback } from "react";
import { BottomDrawer } from "src/components/BottomDrawer/BottomDrawer.component";
import { DrawerLoadRetry } from "src/components/DrawerLoadRetry/DrawerLoadRetry.component";
import { OverlayStack } from "src/components/OverlayStack/OverlayStack.component";
import { PlaylistDrawerProvider } from "src/components/PlaylistDrawer/PlaylistDrawer.context";
import { PlaylistDrawerFooter } from "src/components/PlaylistDrawerFooter/PlaylistDrawerFooter.component";
import { PlaylistDrawerTracks } from "src/components/PlaylistDrawerTracks/PlaylistDrawerTracks.component";
import { PlaylistSelector } from "src/components/PlaylistSelector/PlaylistSelector.component";
import { BELOW_DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useAuth } from "src/context/auth.context";
import { useCrate } from "src/context/crate.context";
import { usePlaylistsQuery } from "src/hooks/queries/usePlaylistsQuery";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { definedProps } from "src/utils/definedProps";
import { resolveActivePlaylistId } from "src/utils/resolveActivePlaylistId";
import styles from "./PlaylistDrawer.module.css";

export interface PlaylistDrawerProps {
  isOpen: boolean;
  onReleaseClick?: (instanceId: string) => void;
  aboveMiniPlayer?: boolean;
  activePlaylistId: string | null;
  onActivePlaylistIdChange: (playlistId: string | null) => void;
  lastPlayedPlaylistId?: string | null;
  onAfterPlaylistCreate?: (playlistId: string) => void;
}

interface PlaylistDrawerMobileProps {
  isOpen: boolean;
  aboveMiniPlayer: boolean;
  playlistSelector: ReactNode;
  drawerContent: ReactNode;
  onClose: () => void;
}

const PlaylistDrawerMobile = ({
  isOpen,
  aboveMiniPlayer,
  playlistSelector,
  drawerContent,
  onClose,
}: PlaylistDrawerMobileProps) => (
  <BottomDrawer
    isOpen={isOpen}
    onClose={onClose}
    chrome
    closeButtonPlacement="floating"
    closeButtonAriaLabel="Close playlist drawer"
    contentClassName={styles.mobileDrawerContentFlushTop}
    dataAttribute="data-collection-side-panel-open"
    headerContent={playlistSelector}
    footer={<PlaylistDrawerFooter />}
    aboveMiniPlayer={aboveMiniPlayer}
  >
    <div className={styles.mobileContent}>{drawerContent}</div>
  </BottomDrawer>
);

interface PlaylistDrawerDesktopProps {
  playlistSelector: ReactNode;
  drawerContent: ReactNode;
}

const PlaylistDrawerDesktop = ({
  playlistSelector,
  drawerContent,
}: PlaylistDrawerDesktopProps) => (
  <div
    className={styles.drawer}
    data-playlist-drawer-desktop
    data-testid="fmdPlaylistDrawer"
  >
    <OverlayStack
      className={styles.overlayStack}
      escapeStackingContext
      popoverZIndex="calc(var(--z-9-playback-dock) + 1)"
    >
      <div className={styles.header}>{playlistSelector}</div>
      <div className={styles.content}>{drawerContent}</div>
    </OverlayStack>
    <PlaylistDrawerFooter />
  </div>
);

export const PlaylistDrawer = ({
  isOpen,
  onReleaseClick,
  aboveMiniPlayer = false,
  activePlaylistId,
  onActivePlaylistIdChange,
  lastPlayedPlaylistId = null,
  onAfterPlaylistCreate,
}: PlaylistDrawerProps) => {
  const { toggleDrawer } = useCrate();
  const isMobile = useMediaQuery(BELOW_DESKTOP_LAYOUT_MEDIA_QUERY);
  const {
    state: { userId },
  } = useAuth();
  const {
    data: playlists = [],
    isError: isPlaylistsLoadError,
    isFetching: isFetchingPlaylists,
    refetch: refetchPlaylists,
  } = usePlaylistsQuery({
    userId,
    enabled: isOpen,
  });
  const effectivePlaylistId = resolveActivePlaylistId({
    playlists,
    activePlaylistId,
    lastPlayedPlaylistId,
  });

  const selectPlaylist = useCallback(
    (playlistId: string | null) => {
      onActivePlaylistIdChange(playlistId);
    },
    [onActivePlaylistIdChange],
  );

  const drawerContent = isPlaylistsLoadError ? (
    <DrawerLoadRetry
      title="Couldn't load your playlists"
      onRetry={() => {
        void refetchPlaylists();
      }}
      isRetrying={isPlaylistsLoadError && isFetchingPlaylists}
      testId="fmdPlaylistDrawerLoadRetry"
    />
  ) : (
    <PlaylistDrawerTracks />
  );

  const playlistSelector = (
    <PlaylistSelector
      activePlaylistId={effectivePlaylistId}
      onPlaylistChange={selectPlaylist}
      className={styles.headerPlaylistSelector}
      enabled={isOpen}
      {...definedProps({
        onAfterPlaylistCreate: onAfterPlaylistCreate,
      })}
    />
  );

  return (
    <PlaylistDrawerProvider
      activePlaylistId={effectivePlaylistId}
      selectPlaylist={selectPlaylist}
      {...definedProps({ onReleaseClick })}
    >
      {isMobile ? (
        <PlaylistDrawerMobile
          isOpen={isOpen}
          aboveMiniPlayer={aboveMiniPlayer}
          playlistSelector={playlistSelector}
          drawerContent={drawerContent}
          onClose={toggleDrawer}
        />
      ) : (
        <PlaylistDrawerDesktop
          playlistSelector={playlistSelector}
          drawerContent={drawerContent}
        />
      )}
    </PlaylistDrawerProvider>
  );
};
