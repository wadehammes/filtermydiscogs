"use client";

import type { ReactNode } from "react";
import { CrateDrawerContext } from "src/components/CrateDrawer/CrateDrawer.context.state";
import { useCrateDrawerState } from "src/components/CrateDrawer/useCrateDrawerState.hook";
import { useCrate, useCrateActions } from "src/context/crate.context";
import { useCurrentView } from "src/hooks/useViewAtoms.hook";
import { definedProps } from "src/utils/definedProps";

interface CrateDrawerProviderProps {
  children: ReactNode;
  onReleaseClick?: (instanceId: string) => void;
}

export const CrateDrawerProvider = ({
  children,
  onReleaseClick,
}: CrateDrawerProviderProps) => {
  const drawerState = useCrateDrawerState();
  const { isPacked, removeFromCrate, setPacked } = useCrate();
  const { updateCrateLayout } = useCrateActions();
  const currentView = useCurrentView();

  return (
    <CrateDrawerContext.Provider
      value={{
        ...drawerState,
        currentView,
        isPacked,
        removeFromCrate,
        setPacked,
        updateCrateLayout,
        ...definedProps({ onReleaseClick }),
      }}
    >
      {children}
    </CrateDrawerContext.Provider>
  );
};
