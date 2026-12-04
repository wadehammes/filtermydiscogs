"use client";

import { createContext } from "react";
import type { useCrateDrawerState } from "src/components/CrateDrawer/useCrateDrawerState.hook";
import type { useCrate, useCrateActions } from "src/context/crate.context";
import type { useCurrentView } from "src/hooks/useViewAtoms.hook";

export type CrateDrawerContextValue = ReturnType<typeof useCrateDrawerState> & {
  currentView: ReturnType<typeof useCurrentView>;
  isPacked: ReturnType<typeof useCrate>["isPacked"];
  removeFromCrate: ReturnType<typeof useCrate>["removeFromCrate"];
  setPacked: ReturnType<typeof useCrate>["setPacked"];
  updateCrateLayout: ReturnType<typeof useCrateActions>["updateCrateLayout"];
  onReleaseClick?: (instanceId: string) => void;
};

export const CrateDrawerContext = createContext<CrateDrawerContextValue | null>(
  null,
);
