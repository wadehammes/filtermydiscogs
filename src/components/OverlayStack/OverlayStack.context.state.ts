"use client";

import { createContext } from "react";

export interface OverlayStackContextValue {
  portalElement: HTMLElement | null;
  popoverZIndex?: string;
}

export const OverlayStackContext = createContext<OverlayStackContextValue>({
  portalElement: null,
});
