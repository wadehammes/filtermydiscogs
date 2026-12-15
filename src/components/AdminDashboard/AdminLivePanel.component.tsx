"use client";

import classNames from "classnames";
import { useEffect, useState } from "react";
import { StatCard } from "src/components/StatCard/StatCard.component";
import { StatsGrid } from "src/components/StatsGrid/StatsGrid.component";
import { formatCommunityStatValue } from "src/lib/formatCommunityStatValue";
import type { AdminPulse } from "src/types/dashboard.types";
import {
  ADMIN_PULSE_EVENT_LABELS,
  formatAdminPulseRelativeTime,
} from "src/utils/adminPulseEvent";
import { buildDiscogsUserProfileUrl } from "src/utils/discogsUserProfileUrl";
import styles from "./AdminLivePanel.module.css";

interface AdminLivePanelProps {
  pulse: AdminPulse | undefined;
  isFetching: boolean;
  isLoading: boolean;
  error: Error | null;
}

export const AdminLivePanel = ({
  pulse,
  isFetching,
  isLoading,
  error,
}: AdminLivePanelProps) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  if (isLoading && !pulse) {
    return (
      <div
        aria-busy="true"
        className={styles.panel}
        data-testid="fmdAdminLivePanel"
      >
        <p className={styles.loading}>Loading live metrics…</p>
      </div>
    );
  }

  if (error && !pulse) {
    return (
      <div className={styles.panel} data-testid="fmdAdminLivePanel">
        <p className={styles.error}>{error.message}</p>
      </div>
    );
  }

  if (!pulse) {
    return null;
  }

  const refreshedLabel = formatAdminPulseRelativeTime(pulse.generatedAt, nowMs);

  return (
    <div className={styles.panel} data-testid="fmdAdminLivePanel">
      <p
        className={classNames(styles.status, {
          [styles.statusLive]: isFetching,
        })}
        data-testid="fmdAdminLiveStatus"
      >
        <span aria-hidden className={styles.statusDot} />
        Updated {refreshedLabel}
      </p>

      <StatsGrid
        columns={{
          mobile: 1,
          tablet: 2,
          desktop: 5,
        }}
      >
        <StatCard
          label="Online (15m)"
          subtext="Last seen touch window"
          value={formatCommunityStatValue(pulse.windows.onlineNow)}
        />
        <StatCard
          label="Opened today"
          value={formatCommunityStatValue(pulse.windows.openedToday)}
        />
        <StatCard
          label="Signups today"
          value={formatCommunityStatValue(pulse.windows.signupsToday)}
        />
        <StatCard
          label="New crates today"
          value={formatCommunityStatValue(pulse.windows.newCratesToday)}
        />
        <StatCard
          label="Playback (1h)"
          subtext="Users with play or listen"
          value={formatCommunityStatValue(pulse.windows.playbackUsersLastHour)}
        />
      </StatsGrid>

      <article className={styles.feedCard}>
        <p className={styles.feedEyebrow}>Recent activity</p>
        {pulse.events.length === 0 ? (
          <p className={styles.feedEmpty}>No recent events yet.</p>
        ) : (
          <ul className={styles.feedList}>
            {pulse.events.map((event) => (
              <li className={styles.feedItem} key={event.id}>
                <span className={styles.feedTime}>
                  {formatAdminPulseRelativeTime(event.occurredAt, nowMs)}
                </span>
                <span className={styles.feedKind}>
                  {ADMIN_PULSE_EVENT_LABELS[event.kind]}
                </span>
                <a
                  className={styles.feedUser}
                  href={buildDiscogsUserProfileUrl(event.username)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {event.username}
                </a>
                {event.detail ? (
                  <span className={styles.feedDetail}>{event.detail}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </article>
    </div>
  );
};
