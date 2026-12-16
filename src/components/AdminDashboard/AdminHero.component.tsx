"use client";

import heroStyles from "src/components/Dashboard/DashboardHero.module.css";
import {
  ScrollReveal,
  ScrollRevealItem,
  TickerNumber,
} from "src/components/ScrollReveal/ScrollReveal.component";
import { formatCommunityStatValue } from "src/lib/formatCommunityStatValue";
import type { AdminPulseWindows, AdminStats } from "src/types/dashboard.types";

interface AdminHeroProps {
  overview: AdminStats["overview"];
  liveWindows: AdminPulseWindows | null;
  isLiveWindowsLoading: boolean;
}

const renderLiveMetricValue = ({
  isLiveWindowsLoading,
  liveWindows,
  value,
}: {
  isLiveWindowsLoading: boolean;
  liveWindows: AdminPulseWindows | null;
  value: number;
}) => {
  if (isLiveWindowsLoading || !liveWindows) {
    return <span className={heroStyles.loading}>—</span>;
  }

  return (
    <TickerNumber active format={formatCommunityStatValue} value={value} />
  );
};

export const AdminHero = ({
  overview,
  liveWindows,
  isLiveWindowsLoading,
}: AdminHeroProps) => {
  return (
    <ScrollReveal
      animateOnView={false}
      as="header"
      className={heroStyles.hero}
      data-testid="fmdAdminHero"
    >
      <ScrollRevealItem className={heroStyles.intro}>
        <p className={heroStyles.eyebrow}>Operations</p>
        <h1 className={heroStyles.title}>Admin</h1>

        <div className={heroStyles.countBlock}>
          <div className={heroStyles.countRow}>
            <TickerNumber
              active
              className={heroStyles.count}
              format={formatCommunityStatValue}
              value={overview.totalUsers}
            />
            <span className={heroStyles.countLabel}>accounts</span>
          </div>

          <p className={heroStyles.tagline}>
            <TickerNumber
              active
              format={formatCommunityStatValue}
              value={overview.totalCrates}
            />{" "}
            crates,{" "}
            <TickerNumber
              active
              format={formatCommunityStatValue}
              value={overview.playlists.totalPlaylists}
            />{" "}
            playlists, and{" "}
            <TickerNumber
              active
              format={formatCommunityStatValue}
              value={overview.totalReleases}
            />{" "}
            saved releases across the platform.
          </p>
        </div>
      </ScrollRevealItem>

      <ScrollRevealItem
        as="aside"
        aria-label="Live platform snapshot"
        className={heroStyles.metricsPanel}
        index={1}
      >
        <dl className={heroStyles.metricsList}>
          <div className={heroStyles.metricItem}>
            <dt className={heroStyles.metricLabel}>Online now</dt>
            <dd className={heroStyles.metricValue}>
              {renderLiveMetricValue({
                isLiveWindowsLoading,
                liveWindows,
                value: liveWindows?.onlineNow ?? 0,
              })}
            </dd>
            <dd className={heroStyles.metricMeta}>
              {renderLiveMetricValue({
                isLiveWindowsLoading,
                liveWindows,
                value: liveWindows?.openedToday ?? 0,
              })}{" "}
              opened today
            </dd>
          </div>

          <div className={heroStyles.metricItem}>
            <dt className={heroStyles.metricLabel}>Signups today</dt>
            <dd className={heroStyles.metricValue}>
              {renderLiveMetricValue({
                isLiveWindowsLoading,
                liveWindows,
                value: liveWindows?.signupsToday ?? 0,
              })}
            </dd>
            <dd className={heroStyles.metricMeta}>
              {renderLiveMetricValue({
                isLiveWindowsLoading,
                liveWindows,
                value: liveWindows?.playbackUsersLastHour ?? 0,
              })}{" "}
              played in the last hour
            </dd>
          </div>
        </dl>
      </ScrollRevealItem>
    </ScrollReveal>
  );
};
