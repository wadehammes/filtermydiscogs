"use client";

import { useAtom } from "jotai";
import { useLayoutEffect } from "react";
import { playbackDockMobileInScrollAtom } from "src/atoms/playbackDockUi.atoms";

export const usePlaybackDockMobileInScroll = (enabled: boolean): void => {
  const [, setInScroll] = useAtom(playbackDockMobileInScrollAtom);

  useLayoutEffect(() => {
    if (!enabled) {
      setInScroll(false);
      return undefined;
    }

    setInScroll(true);

    return () => {
      setInScroll(false);
    };
  }, [enabled, setInScroll]);
};
