"use client";

import { useContext } from "react";
import { CrateDrawerContext } from "src/components/CrateDrawer/CrateDrawer.context.state";

export const useCrateDrawerContext = () => {
  const context = useContext(CrateDrawerContext);

  if (!context) {
    throw new Error(
      "useCrateDrawerContext must be used within CrateDrawerProvider",
    );
  }

  return context;
};
