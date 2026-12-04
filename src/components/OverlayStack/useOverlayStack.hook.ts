"use client";

import type { CSSProperties } from "react";
import { useContext } from "react";
import { OverlayStackContext } from "src/components/OverlayStack/OverlayStack.context.state";

export const useOverlayStack = () => useContext(OverlayStackContext);

export const useOverlayStackPortal = (): HTMLElement | null =>
  useContext(OverlayStackContext).portalElement;

export const usePortaledOverlayContainer = (): HTMLElement | undefined => {
  const portalElement = useOverlayStackPortal();
  return portalElement ?? undefined;
};

export const useOverlayStackPositionerStyle = (): CSSProperties => {
  const { popoverZIndex } = useOverlayStack();
  return popoverZIndex ? { zIndex: popoverZIndex } : {};
};
