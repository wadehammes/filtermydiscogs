"use client";

import { type ReactNode, useCallback } from "react";
import { PlaybackPageShellProvider } from "src/components/PlaybackPageShell/PlaybackPageShell.context";
import { usePlaybackPageShellMountSetters } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import { PlaybackProvidersShell } from "src/components/PlaybackProvidersShell.component";
import { useHasReleasePlaybackProvider } from "src/context/releasePlayback.context";
import styles from "./PublicSharePlaybackShell.module.css";

interface PublicSharePlaybackShellProps {
  children: ReactNode;
}

const PublicSharePlaybackWorkspace = ({
  children,
}: {
  children: ReactNode;
}) => {
  const { setOverlayPortalElement } = usePlaybackPageShellMountSetters();

  const setOverlayPortalRef = useCallback(
    (node: HTMLDivElement | null) => {
      setOverlayPortalElement(node);
    },
    [setOverlayPortalElement],
  );

  return (
    <div className={styles.shell} data-testid="fmdPublicSharePlaybackShell">
      <div className={styles.workspace}>
        {children}
        <div
          ref={setOverlayPortalRef}
          className={styles.overlayPortal}
          data-playback-overlay-portal
        />
      </div>
    </div>
  );
};

export const PublicSharePlaybackShell = ({
  children,
}: PublicSharePlaybackShellProps) => {
  const hasProvider = useHasReleasePlaybackProvider();

  const workspace = (
    <PlaybackPageShellProvider scrollElement={null}>
      <PublicSharePlaybackWorkspace>{children}</PublicSharePlaybackWorkspace>
    </PlaybackPageShellProvider>
  );

  if (hasProvider) {
    return workspace;
  }

  return <PlaybackProvidersShell>{workspace}</PlaybackProvidersShell>;
};
