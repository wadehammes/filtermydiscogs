import { faker } from "@faker-js/faker";
import { adminStatsTopUserFactory } from "src/tests/factories/AdminStatsTopUser.factory";
import { adminStatsTopUserTrackFactory } from "src/tests/factories/AdminStatsTopUserTrack.factory";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type {
  AdminStats,
  AdminStatsRecentActivityPeriod,
} from "src/types/dashboard.types";
import type { KeysMatch } from "src/types/KeysMatch";

type AdminStatsFactoryOptions = Record<string, never>;

const emptyRecentActivityPeriod = (): AdminStatsRecentActivityPeriod => ({
  newUsers: 0,
  newCrates: 0,
  newReleases: 0,
  newPublicCrates: 0,
  newSetMarkers: 0,
  newPackedReleases: 0,
  newPlaylists: 0,
  newUserTracks: 0,
  activePlaybackUsers: 0,
});

class AdminStatsFactory extends BaseFactory<
  AdminStats,
  AdminStatsFactoryOptions,
  unknown,
  Partial<AdminStats>
> {
  build(
    attributes?: Partial<AdminStats>,
    _options?: AdminStatsFactoryOptions,
  ): AdminStats {
    const instance: AdminStats = {
      overview: {
        totalUsers: faker.number.int({ min: 1, max: 100 }),
        totalCrates: faker.number.int({ min: 0, max: 500 }),
        totalReleases: faker.number.int({ min: 0, max: 10_000 }),
        crateFeatures: {
          publicCrates: 0,
          packedEnabledCrates: 0,
          cratesWithNotes: 0,
          totalSetMarkers: 0,
          packedReleases: 0,
        },
        playlists: {
          totalPlaylists: 0,
          totalPlaylistTracks: 0,
          usersWithPlaylists: 0,
          publicPlaylists: 0,
          publicViews: 0,
          publicPlays: 0,
        },
      },
      engagement: {
        seenUsers: { last7Days: 0, last30Days: 0 },
        activeUsers: { last7Days: 0, last30Days: 0 },
        returningUsers: { last7Days: 0, last30Days: 0 },
        returningUsersTimeSeries: {
          last7Days: [],
          last30Days: [],
          last90Days: [],
        },
        signupFunnel: {
          usersWithNoCrates: 0,
          usersWithCrates: 0,
        },
        averages: {
          cratesPerUser: 0,
          releasesPerCrate: 0,
        },
        staleAccounts: 0,
      },
      accountContact: {
        usersWithEmail: 0,
        marketingOptInEnabled: 0,
        welcomeEmailSent: 0,
      },
      accountPreferences: {
        persistFiltersEnabled: 0,
        analyticsConsent: {
          enabled: 0,
          disabled: 0,
          unset: 0,
        },
        autoPlayOnQueueAddEnabled: 0,
        extendQueueWithSimilarReleasesEnabled: 0,
        themes: [],
        defaultViews: [],
        defaultSidePanels: [],
        savedViews: {
          usersWithSavedViews: 0,
          totalSavedViews: 0,
          countBreakdown: [],
        },
      },
      recentActivity: {
        last7Days: emptyRecentActivityPeriod(),
        last30Days: emptyRecentActivityPeriod(),
      },
      topUsers: {
        byCrates: [adminStatsTopUserFactory.build()],
        byReleases: [adminStatsTopUserFactory.build()],
      },
      growth: {
        users: [],
        crates: [],
        releases: [],
        publicCrates: [],
        setMarkers: [],
      },
      userTracks: {
        overview: {
          totalTrackRows: 0,
          usersWithTracks: 0,
          totalPlays: 0,
          totalListens: 0,
          tracksWithOverrides: 0,
          usersWithOverrides: 0,
        },
        growth: [],
        topUsers: {
          byPlays: [adminStatsTopUserFactory.build()],
          byListens: [adminStatsTopUserFactory.build()],
        },
        topTracks: {
          byPlays: [adminStatsTopUserTrackFactory.build()],
          byListens: [adminStatsTopUserTrackFactory.build()],
        },
      },
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<AdminStats, typeof instance> =
      undefined;

    return factoryBuilt;
  }

  routeDefaults(): AdminStats {
    return this.build({
      overview: {
        totalUsers: 10,
        totalCrates: 0,
        totalReleases: 0,
        crateFeatures: {
          publicCrates: 0,
          packedEnabledCrates: 0,
          cratesWithNotes: 0,
          totalSetMarkers: 0,
          packedReleases: 0,
        },
        playlists: {
          totalPlaylists: 0,
          totalPlaylistTracks: 0,
          usersWithPlaylists: 0,
          publicPlaylists: 0,
          publicViews: 0,
          publicPlays: 0,
        },
      },
    });
  }
}

export const adminStatsFactory = new AdminStatsFactory();
