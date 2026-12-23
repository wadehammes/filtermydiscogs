"use client";

import classNames from "classnames";
import mobileMenuStyles from "src/components/StickyHeaderBar/MobileMenu.module.css";
import { useCrateActions, useCrateState } from "src/context/crate.context";
import CratesIcon from "src/styles/icons/crates-thin.svg";
import { PlaylistThinIcon } from "src/styles/icons/PlaylistThinIcon.component";
import styles from "./CollectionSidePanelMobileNavIcons.module.css";

export const CollectionSidePanelMobileNavIcons = () => {
  const { sidePanel, isDrawerOpen, isSidePanelDefaultPending } =
    useCrateState();
  const { selectSidePanel } = useCrateActions();

  const highlightActive = isDrawerOpen && !isSidePanelDefaultPending;
  const cratesActive = highlightActive && sidePanel === "crates";
  const playlistsActive = highlightActive && sidePanel === "playlists";

  return (
    <>
      <button
        type="button"
        className={classNames(mobileMenuStyles.filtersButton, {
          [mobileMenuStyles.active]: cratesActive,
        })}
        data-testid="fmdMobileCollectionSidePanelCrates"
        aria-label={cratesActive ? "Crates, close panel" : "Crates, open panel"}
        aria-pressed={cratesActive}
        onClick={() => {
          selectSidePanel("crates");
        }}
      >
        <span
          className={classNames(mobileMenuStyles.filterIcon, {
            [styles.activeMarker]: cratesActive,
          })}
        >
          <CratesIcon aria-hidden />
        </span>
      </button>
      <button
        type="button"
        className={classNames(mobileMenuStyles.filtersButton, {
          [mobileMenuStyles.active]: playlistsActive,
        })}
        data-testid="fmdMobileCollectionSidePanelPlaylists"
        aria-label={
          playlistsActive ? "Playlists, close panel" : "Playlists, open panel"
        }
        aria-pressed={playlistsActive}
        onClick={() => {
          selectSidePanel("playlists");
        }}
      >
        <span
          className={classNames(mobileMenuStyles.filterIcon, {
            [styles.activeMarker]: playlistsActive,
          })}
        >
          <PlaylistThinIcon aria-hidden />
        </span>
      </button>
    </>
  );
};
