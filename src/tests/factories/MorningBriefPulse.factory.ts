import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import {
  MORNING_BRIEF_PULSE_WINDOW_HOURS,
  type MorningBriefPulse,
} from "src/types/morning-brief-pulse.types";

type MorningBriefPulseFactoryOptions = Record<string, never>;

const defaultActivity: MorningBriefPulse["activity"] = {
  newUsers: 2,
  newCrates: 5,
  newReleases: 40,
  newPublicCrates: 1,
  newSetMarkers: 0,
  newPackedReleases: 3,
  newPlaylists: 1,
  newUserTracks: 12,
  activePlaybackUsers: 8,
  tracksWithRecentPlay24h: 30,
  tracksWithRecentListen24h: 22,
};

class MorningBriefPulseFactory extends BaseFactory<
  MorningBriefPulse,
  MorningBriefPulseFactoryOptions
> {
  build(attributes?: Partial<MorningBriefPulse>): MorningBriefPulse {
    const instance: MorningBriefPulse = {
      asOf: "2026-12-14T13:00:00.000Z",
      windowHours: MORNING_BRIEF_PULSE_WINDOW_HOURS,
      etDateLabel: "Sunday, December 14, 2026",
      activity: { ...defaultActivity },
    };

    return mergeFactoryAttributes(instance, attributes);
  }
}

export const morningBriefPulseFactory = new MorningBriefPulseFactory();
