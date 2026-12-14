import type { AdminStatsRecentActivityPeriod } from "src/types/dashboard.types";

export const MORNING_BRIEF_PULSE_WINDOW_HOURS = 24 as const;

export type MorningBriefPulseActivity = AdminStatsRecentActivityPeriod & {
  tracksWithRecentPlay24h: number;
  tracksWithRecentListen24h: number;
};

export type MorningBriefPulse = {
  asOf: string;
  windowHours: typeof MORNING_BRIEF_PULSE_WINDOW_HOURS;
  etDateLabel: string;
  activity: MorningBriefPulseActivity;
};
