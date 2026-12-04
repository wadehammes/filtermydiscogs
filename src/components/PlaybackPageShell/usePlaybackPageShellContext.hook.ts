"use client";

import { type RefObject, useContext, useLayoutEffect } from "react";
import { PlaybackPageShellContext } from "src/components/PlaybackPageShell/PlaybackPageShell.context.state";

export const usePlaybackPageScrollElement = (): HTMLElement | null =>
  useContext(PlaybackPageShellContext).scrollElement;

export const usePlaybackPageScrollLockCountRef = (): RefObject<number> =>
  useContext(PlaybackPageShellContext).scrollLockCountRef;

export const usePlaybackPageOverlayPortal = (): HTMLElement | null =>
  useContext(PlaybackPageShellContext).overlayPortalElement;

export const usePlaybackPageShellMountSetters = () => {
  const { setOverlayPortalElement } = useContext(PlaybackPageShellContext);

  return { setOverlayPortalElement };
};

export const usePlaybackPageScrollToTop = (): (() => void) =>
  useContext(PlaybackPageShellContext).scrollToTop;

export const usePlaybackPageScrollToTopRegistration = (): ((
  handler: (() => void) | null,
) => void) => useContext(PlaybackPageShellContext).registerScrollToTop;

export const usePlaybackPageScrollLock = (enabled: boolean): void => {
  const { lockScroll, unlockScroll } = useContext(PlaybackPageShellContext);

  useLayoutEffect(() => {
    if (!enabled) {
      return undefined;
    }

    lockScroll();

    return unlockScroll;
  }, [enabled, lockScroll, unlockScroll]);
};
