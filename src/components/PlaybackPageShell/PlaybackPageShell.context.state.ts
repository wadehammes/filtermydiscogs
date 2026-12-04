"use client";

import { createContext, type RefObject } from "react";

export interface PlaybackPageShellContextValue {
  scrollElement: HTMLElement | null;
  scrollLockCountRef: RefObject<number>;
  lockScroll: () => void;
  unlockScroll: () => void;
  overlayPortalElement: HTMLElement | null;
  setOverlayPortalElement: (element: HTMLElement | null) => void;
  registerScrollToTop: (handler: (() => void) | null) => void;
  scrollToTop: () => void;
}

const noop = () => {};

const defaultScrollLockCountRef: RefObject<number> = { current: 0 };

const defaultContextValue: PlaybackPageShellContextValue = {
  scrollElement: null,
  scrollLockCountRef: defaultScrollLockCountRef,
  lockScroll: noop,
  unlockScroll: noop,
  overlayPortalElement: null,
  setOverlayPortalElement: noop,
  registerScrollToTop: noop,
  scrollToTop: noop,
};

export const PlaybackPageShellContext =
  createContext<PlaybackPageShellContextValue>(defaultContextValue);
