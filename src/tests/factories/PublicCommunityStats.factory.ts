import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PublicCommunityStats } from "src/types/public-stats.types";

type PublicCommunityStatsFactoryOptions = Record<string, never>;

class PublicCommunityStatsFactory extends BaseFactory<
  PublicCommunityStats,
  PublicCommunityStatsFactoryOptions
> {
  build(
    attributes?: Partial<PublicCommunityStats>,
    _options?: PublicCommunityStatsFactoryOptions,
  ): PublicCommunityStats {
    const instance = {
      totalCollectors: faker.number.int({ min: 1, max: 500 }),
      totalCrates: faker.number.int({ min: 0, max: 10_000 }),
      totalPublicCrates: faker.number.int({ min: 0, max: 1_000 }),
      totalPlaylists: faker.number.int({ min: 0, max: 5_000 }),
      totalPublicPlaylists: faker.number.int({ min: 0, max: 500 }),
      totalReleases: faker.number.int({ min: 0, max: 100_000 }),
      totalTracksSaved: faker.number.int({ min: 0, max: 50_000 }),
      totalTrackPlays: faker.number.int({ min: 0, max: 1_000_000 }),
    } satisfies PublicCommunityStats;

    const factoryBuilt: PublicCommunityStats = {
      ...instance,
      ...(attributes ?? {}),
    };

    const _allKeysMustBeInTheInstance: KeysMatch<
      PublicCommunityStats,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const publicCommunityStatsFactory = new PublicCommunityStatsFactory();
