"use client";

import { usePlaylistDrawerContext } from "src/components/PlaylistDrawer/usePlaylistDrawerContext.hook";
import type { PlaylistDrawerStatEntry } from "src/utils/playlistDrawerStats";
import styles from "./PlaylistDrawerStats.module.css";

export interface PlaylistDrawerStatsProps {
  entries: PlaylistDrawerStatEntry[];
}

export const PlaylistDrawerStats = ({ entries }: PlaylistDrawerStatsProps) => {
  const { statsPanelOpen } = usePlaylistDrawerContext();

  if (!statsPanelOpen || entries.length === 0) {
    return null;
  }

  return (
    <section
      className={styles.root}
      aria-label="Playlist stats"
      data-testid="fmdPlaylistDrawerStats"
    >
      <dl className={styles.statList}>
        {entries.map((entry) => (
          <div key={entry.id} className={styles.statItem}>
            <dt className={styles.statLabel}>{entry.label}</dt>
            <dd className={styles.statValue}>{entry.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
