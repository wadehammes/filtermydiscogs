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

const PublicSharePlaybackShellFrame = ({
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
      {children}
      <div
        ref={setOverlayPortalRef}
        className={styles.overlayPortal}
        data-playback-overlay-portal
      />
    </div>
  );
};

export const PublicSharePlaybackShell = ({
  children,
}: PublicSharePlaybackShellProps) => {
  const hasProvider = useHasReleasePlaybackProvider();
  const content = (
    <PlaybackPageShellProvider scrollElement={null}>
      <PublicSharePlaybackShellFrame>{children}</PublicSharePlaybackShellFrame>
    </PlaybackPageShellProvider>
  );

  if (hasProvider) {
    return content;
  }

  return <PlaybackProvidersShell>{content}</PlaybackProvidersShell>;
};
