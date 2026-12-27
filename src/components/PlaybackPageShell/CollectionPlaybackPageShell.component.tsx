"use client";

import type { ReactNode } from "react";
import { StickyHeaderBar } from "src/components/StickyHeaderBar/StickyHeaderBar.component";
import { definedProps } from "src/utils/definedProps";
import { PlaybackPageShell } from "./PlaybackPageShell.component";

interface CollectionPlaybackPageShellProps {
  children: ReactNode;
  className?: string;
  currentPage?: string;
  allReleasesLoaded?: boolean;
  hideFilters?: boolean;
  mainClassName?: string;
  mobilePlaybackDockInScroll?: boolean;
  overlays?: ReactNode;
  scrollElement?: HTMLElement | null;
  subheader?: ReactNode;
}

export const CollectionPlaybackPageShell = ({
  children,
  className,
  currentPage,
  allReleasesLoaded = true,
  hideFilters = false,
  mainClassName,
  mobilePlaybackDockInScroll = false,
  overlays,
  scrollElement,
  subheader,
}: CollectionPlaybackPageShellProps) => {
  const headerBarProps = definedProps({
    allReleasesLoaded,
    currentPage,
    hideFilters,
  });

  return (
    <PlaybackPageShell
      fillViewport
      {...definedProps({
        className,
        mainClassName,
        mobilePlaybackDockInScroll,
        overlays,
        scrollElement,
      })}
      header={<StickyHeaderBar {...headerBarProps} part="nav" />}
      subheader={
        subheader ??
        (hideFilters ? undefined : (
          <StickyHeaderBar {...headerBarProps} part="filters" />
        ))
      }
    >
      {children}
    </PlaybackPageShell>
  );
};
