"use client";

import { useEffect } from "react";
import { pauseLoginPreviewPlayersInDocument } from "src/constants/loginPreviewMedia";

export const MarketingLoginPreviewCleanup = () => {
  useEffect(() => {
    pauseLoginPreviewPlayersInDocument();
  }, []);

  return null;
};
