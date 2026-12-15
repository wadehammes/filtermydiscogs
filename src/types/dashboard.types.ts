import type { DiscogsRelease } from "./discogs-release.types";

export interface CollectionValue {
  minimum: number;
  median: number;
  maximum: number;
}

export interface CollectionStats {
  totalReleases: number;
  uniqueArtists: number;
  uniqueLabels: number;
  averageRating: number;
  totalStyles: number;
  totalGenres: number;
}

export interface GrowthDataPoint {
  date: string;
  count: number;
  cumulative: number;
}

export interface YearInReviewArtistEntry {
  label: string;
  count: number;
}

export interface YearInReviewGenreDriftEntry {
  label: string;
  recentCount: number;
  priorCount: number;
  recentShare: number;
  priorShare: number;
  changePoints: number;
}

export interface YearInReviewSummary {
  recentPeriodAdds: number;
  priorPeriodAdds: number;
  addsChangePercent: number | null;
  topNewArtists: YearInReviewArtistEntry[];
  genreDrift: YearInReviewGenreDriftEntry[];
}

export type YearInReviewTimeframe = "week" | "month" | "quarter" | "year";

export interface YearInReviewTimeframeMeta {
  eyebrow: string;
  recentLabel: string;
  priorLabel: string;
  compareLabel: string;
}

export interface AcquisitionPeriodHighlight {
  label: string;
  count: number;
}

export interface AcquisitionStreaksSummary {
  longestGapDays: number;
  longestGapStart: string | null;
  longestGapEnd: string | null;
  busiestDay: AcquisitionPeriodHighlight | null;
  busiestMonth: AcquisitionPeriodHighlight | null;
  busiestQuarter: AcquisitionPeriodHighlight | null;
  leastBusyQuarter: AcquisitionPeriodHighlight | null;
}

export interface DuplicateGroup {
  key: string;
  type: "master_id" | "title_artist";
  releases: DiscogsRelease[];
}

export interface DistributionData {
  label: string;
  value: number;
  count: number;
}

export interface FormatMixSummary {
  topMediaType: string;
  topMediaTypePercent: number;
  topTags: Array<{ label: string; count: number }>;
}

export interface CollectionHealth {
  duplicateCount: number;
  potentialDuplicates: number;
  releasesWithoutRating: number;
  duplicateGroups: DuplicateGroup[];
}

export interface MostCratedRelease {
  instance_id: string;
  crate_count: number;
  release: DiscogsRelease;
}

export interface TopUserTrack {
  track_key: string;
  instance_id: string;
  track_title: string;
  track_position: string;
  artist: string | null;
  release_title: string | null;
  release_thumb: string | null;
  play_count: number;
  listen_count: number;
}

export interface TopUserTracksResponse {
  most_played: TopUserTrack[];
  most_listened: TopUserTrack[];
}

export interface AdminStatsTopUser {
  user_id: number;
  username: string;
  count: number;
}

export interface AdminStatsGrowthDataPoint {
  month: string;
  count: number;
}

export interface AdminStatsDailyCountPoint {
  date: string;
  count: number;
}

export interface AdminStatsReturningUsersTimeSeries {
  last7Days: AdminStatsDailyCountPoint[];
  last30Days: AdminStatsDailyCountPoint[];
  last90Days: AdminStatsDailyCountPoint[];
}

export interface AdminStatsCrateFeatures {
  publicCrates: number;
  packedEnabledCrates: number;
  cratesWithNotes: number;
  totalSetMarkers: number;
  packedReleases: number;
}

export interface AdminStatsPlaylistsOverview {
  totalPlaylists: number;
  totalPlaylistTracks: number;
  usersWithPlaylists: number;
  publicPlaylists: number;
  publicViews: number;
  publicPlays: number;
}

export interface AdminStatsRecentActivityPeriod {
  newUsers: number;
  newCrates: number;
  newReleases: number;
  newPublicCrates: number;
  newSetMarkers: number;
  newPackedReleases: number;
  newPlaylists: number;
  newUserTracks: number;
  activePlaybackUsers: number;
}

export interface AdminStatsUserTrackOverview {
  totalTrackRows: number;
  usersWithTracks: number;
  totalPlays: number;
  totalListens: number;
  tracksWithOverrides: number;
  usersWithOverrides: number;
}

export type AdminStatsUserTrackPlaybackWindow = Pick<
  AdminStatsRecentActivityPeriod,
  "newUserTracks" | "activePlaybackUsers"
>;

export interface AdminStatsTopUserTrack {
  user_id: number;
  username: string;
  track_key: string;
  track_title: string;
  artist: string | null;
  release_title: string | null;
  count: number;
}

export interface AdminStatsUserTracks {
  overview: AdminStatsUserTrackOverview;
  growth: AdminStatsGrowthDataPoint[];
  topUsers: {
    byPlays: AdminStatsTopUser[];
    byListens: AdminStatsTopUser[];
  };
  topTracks: {
    byPlays: AdminStatsTopUserTrack[];
    byListens: AdminStatsTopUserTrack[];
  };
}

export interface FetchAdminUserTrackStatsResult {
  userTracks: AdminStatsUserTracks;
  playbackActivity: {
    last7Days: AdminStatsUserTrackPlaybackWindow;
    last30Days: AdminStatsUserTrackPlaybackWindow;
  };
}

export interface AdminStatsPreferenceBreakdownRow {
  key: string;
  count: number;
}

export interface AdminStatsSavedViews {
  usersWithSavedViews: number;
  totalSavedViews: number;
  countBreakdown: AdminStatsPreferenceBreakdownRow[];
}

export interface AdminStatsAccountContact {
  usersWithEmail: number;
  marketingOptInEnabled: number;
  welcomeEmailSent: number;
}

export interface AdminStatsAccountPreferences {
  persistFiltersEnabled: number;
  analyticsConsent: {
    enabled: number;
    disabled: number;
    unset: number;
  };
  autoPlayOnQueueAddEnabled: number;
  extendQueueWithSimilarReleasesEnabled: number;
  themes: AdminStatsPreferenceBreakdownRow[];
  defaultViews: AdminStatsPreferenceBreakdownRow[];
  defaultSidePanels: AdminStatsPreferenceBreakdownRow[];
  savedViews: AdminStatsSavedViews;
}

export interface AdminStatsEngagement {
  seenUsers: {
    last7Days: number;
    last30Days: number;
  };
  activeUsers: {
    last7Days: number;
    last30Days: number;
  };
  returningUsers: {
    last7Days: number;
    last30Days: number;
  };
  returningUsersTimeSeries: AdminStatsReturningUsersTimeSeries;
  signupFunnel: {
    usersWithNoCrates: number;
    usersWithCrates: number;
  };
  averages: {
    cratesPerUser: number;
    releasesPerCrate: number;
  };
  staleAccounts: number;
}

export type AdminPulseEventKind =
  "signup" | "opened_app" | "new_crate" | "new_playlist" | "playback";

export interface AdminPulseEvent {
  id: string;
  kind: AdminPulseEventKind;
  occurredAt: string;
  username: string;
  userId: number;
  detail?: string;
}

export interface AdminPulseWindows {
  onlineNow: number;
  openedToday: number;
  signupsToday: number;
  newCratesToday: number;
  playbackUsersLastHour: number;
}

export interface AdminPulse {
  generatedAt: string;
  windows: AdminPulseWindows;
  events: AdminPulseEvent[];
}

export interface AdminStats {
  overview: {
    totalUsers: number;
    totalCrates: number;
    totalReleases: number;
    crateFeatures: AdminStatsCrateFeatures;
    playlists: AdminStatsPlaylistsOverview;
  };
  engagement: AdminStatsEngagement;
  accountContact: AdminStatsAccountContact;
  accountPreferences: AdminStatsAccountPreferences;
  recentActivity: {
    last7Days: AdminStatsRecentActivityPeriod;
    last30Days: AdminStatsRecentActivityPeriod;
  };
  topUsers: {
    byCrates: AdminStatsTopUser[];
    byReleases: AdminStatsTopUser[];
  };
  growth: {
    users: AdminStatsGrowthDataPoint[];
    crates: AdminStatsGrowthDataPoint[];
    releases: AdminStatsGrowthDataPoint[];
    publicCrates: AdminStatsGrowthDataPoint[];
    setMarkers: AdminStatsGrowthDataPoint[];
  };
  userTracks: AdminStatsUserTracks;
}

export interface CollectionMilestone {
  label: string;
  value: string;
  description?: string;
}

export interface StyleEvolutionData {
  period: string;
  styles: Array<{ name: string; count: number }>;
}

export interface CollectionAnalytics {
  stats: CollectionStats;
  growth: GrowthDataPoint[];
  health: CollectionHealth;
  acquisitionStreaks: AcquisitionStreaksSummary | null;
  styleDistribution: DistributionData[];
  genreDistribution: DistributionData[];
  decadeDistribution: DistributionData[];
  mediaTypeDistribution: DistributionData[];
  formatTagDistribution: DistributionData[];
  formatMix: FormatMixSummary | null;
  artistDistribution: DistributionData[];
  labelDistribution: DistributionData[];
  milestones: CollectionMilestone[];
  styleEvolution: StyleEvolutionData[];
}
