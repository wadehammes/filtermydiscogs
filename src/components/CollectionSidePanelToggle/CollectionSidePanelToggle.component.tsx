"use client";

import classNames from "classnames";
import { IconButton } from "src/components/IconButton/IconButton.component";
import { SegmentedControl } from "src/components/SegmentedControl/SegmentedControl.component";
import type { CollectionSidePanelMode } from "src/hooks/useCrateDrawer.hook";
import CratesIcon from "src/styles/icons/crates-thin.svg";
import { PlaylistThinIcon } from "src/styles/icons/PlaylistThinIcon.component";
import segmentedStyles from "src/styles/modules/segmented-control.module.css";
import styles from "./CollectionSidePanelToggle.module.css";

export interface CollectionSidePanelToggleProps {
  sidePanel: CollectionSidePanelMode;
  isDrawerOpen: boolean;
  onSelectSidePanel: (panel: CollectionSidePanelMode) => void;
  deferSegmentHighlight?: boolean;
  className?: string;
}

export const CollectionSidePanelToggle = ({
  sidePanel,
  isDrawerOpen,
  onSelectSidePanel,
  deferSegmentHighlight = false,
  className,
}: CollectionSidePanelToggleProps) => {
  const highlightActive = isDrawerOpen && !deferSegmentHighlight;
  const cratesActive = highlightActive && sidePanel === "crates";
  const playlistsActive = highlightActive && sidePanel === "playlists";

  return (
    <div
      className={classNames(styles.wrapper, className)}
      data-testid="fmdCollectionSidePanelToggle"
    >
      <SegmentedControl legend="Crates and playlists">
        <IconButton
          className={classNames(segmentedStyles.segment, {
            [segmentedStyles.active]: cratesActive,
          })}
          iconClassName={styles.segmentIcon}
          label="Crates"
          onClick={() => {
            onSelectSidePanel("crates");
          }}
          title={cratesActive ? "Close crates" : "Crates"}
          aria-label={
            cratesActive ? "Crates, close panel" : "Crates, open panel"
          }
          aria-pressed={cratesActive}
        >
          <CratesIcon />
        </IconButton>
        <IconButton
          className={classNames(segmentedStyles.segment, {
            [segmentedStyles.active]: playlistsActive,
          })}
          iconClassName={styles.segmentIcon}
          label="Playlists"
          onClick={() => {
            onSelectSidePanel("playlists");
          }}
          title={playlistsActive ? "Close playlists" : "Playlists"}
          aria-label={
            playlistsActive ? "Playlists, close panel" : "Playlists, open panel"
          }
          aria-pressed={playlistsActive}
        >
          <PlaylistThinIcon />
        </IconButton>
      </SegmentedControl>
    </div>
  );
};
