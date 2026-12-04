"use client";

import {
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { PlaybackPageShellContext } from "src/components/PlaybackPageShell/PlaybackPageShell.context.state";
import {
  type DocumentScrollLockSnapshot,
  lockDocumentForOverlayScroll,
  restoreDocumentOverlayScroll,
} from "./documentScrollLock";
import {
  applyPlaybackPageScrollLock,
  lockPlaybackPageScrollElement,
  restorePlaybackPageScrollElement,
} from "./playbackPageScrollLock";

interface PlaybackPageShellProviderProps {
  scrollElement: HTMLElement | null;
  children: ReactNode;
}

export const PlaybackPageShellProvider = ({
  scrollElement,
  children,
}: PlaybackPageShellProviderProps) => {
  const scrollElementRef = useRef(scrollElement);
  const previousScrollElementRef = useRef<HTMLElement | null>(scrollElement);
  scrollElementRef.current = scrollElement;

  const lockCountRef = useRef(0);
  const snapshotRef = useRef<ReturnType<
    typeof lockPlaybackPageScrollElement
  > | null>(null);
  const documentLockSnapshotRef = useRef<DocumentScrollLockSnapshot | null>(
    null,
  );
  const [overlayPortalElement, setOverlayPortalElementState] =
    useState<HTMLElement | null>(null);
  const scrollToTopHandlerRef = useRef<(() => void) | null>(null);

  const setOverlayPortalElement = useCallback((element: HTMLElement | null) => {
    setOverlayPortalElementState(element);
  }, []);

  const registerScrollToTop = useCallback((handler: (() => void) | null) => {
    scrollToTopHandlerRef.current = handler;
  }, []);

  const scrollToTop = useCallback(() => {
    const handler = scrollToTopHandlerRef.current;

    if (handler) {
      handler();
      return;
    }

    const element = scrollElementRef.current;

    if (element) {
      element.scrollTo({
        top: 0,
        behavior: "smooth",
      });
      return;
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  const applyDocumentLock = useCallback(() => {
    if (documentLockSnapshotRef.current) {
      return;
    }

    documentLockSnapshotRef.current = lockDocumentForOverlayScroll();
  }, []);

  const releaseDocumentLock = useCallback(() => {
    const snapshot = documentLockSnapshotRef.current;

    if (!snapshot) {
      return;
    }

    restoreDocumentOverlayScroll(snapshot);
    documentLockSnapshotRef.current = null;
  }, []);

  const applyLock = useCallback(() => {
    const element = scrollElementRef.current;

    if (element && !snapshotRef.current) {
      snapshotRef.current = lockPlaybackPageScrollElement(element);
      applyPlaybackPageScrollLock(element);
    }

    applyDocumentLock();
  }, [applyDocumentLock]);

  const releaseLock = useCallback(() => {
    const element = scrollElementRef.current;
    const snapshot = snapshotRef.current;

    if (element && snapshot) {
      restorePlaybackPageScrollElement(element, snapshot);
      snapshotRef.current = null;
    }

    releaseDocumentLock();
  }, [releaseDocumentLock]);

  const lockScroll = useCallback(() => {
    lockCountRef.current += 1;

    if (lockCountRef.current === 1) {
      applyLock();
    }
  }, [applyLock]);

  const unlockScroll = useCallback(() => {
    if (lockCountRef.current === 0) {
      return;
    }

    lockCountRef.current -= 1;

    if (lockCountRef.current === 0) {
      releaseLock();
    }
  }, [releaseLock]);

  useLayoutEffect(() => {
    const previousElement = previousScrollElementRef.current;
    previousScrollElementRef.current = scrollElement;

    if (lockCountRef.current === 0 || previousElement === scrollElement) {
      return;
    }

    if (previousElement && snapshotRef.current) {
      restorePlaybackPageScrollElement(previousElement, snapshotRef.current);
      snapshotRef.current = null;
    }

    applyLock();
  }, [scrollElement, applyLock]);

  const value = useMemo(
    () => ({
      scrollElement,
      scrollLockCountRef: lockCountRef,
      lockScroll,
      unlockScroll,
      overlayPortalElement,
      setOverlayPortalElement,
      registerScrollToTop,
      scrollToTop,
    }),
    [
      scrollElement,
      lockScroll,
      unlockScroll,
      overlayPortalElement,
      setOverlayPortalElement,
      registerScrollToTop,
      scrollToTop,
    ],
  );

  return (
    <PlaybackPageShellContext.Provider value={value}>
      {children}
    </PlaybackPageShellContext.Provider>
  );
};
