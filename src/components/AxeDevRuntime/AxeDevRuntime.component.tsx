"use client";

import { useEffect } from "react";
import { resolveAxeDevEnabled } from "src/lib/axe/resolveAxeDevEnabled";
import { startAxeDevScanner } from "src/lib/axe/runAxeDevScanner.client";

const AXE_DEBOUNCE_MS = 1000;

export const AxeDevRuntime = () => {
  useEffect(() => {
    if (!resolveAxeDevEnabled()) {
      return;
    }

    return startAxeDevScanner(AXE_DEBOUNCE_MS);
  }, []);

  return null;
};
