import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PlaylistSummary } from "src/types/playlist.types";

type PlaylistSummaryFactoryOptions = Record<string, never>;

type PlaylistSummaryFactoryBase = {
  id: PlaylistSummary["id"];
  name: PlaylistSummary["name"];
  trackCount: PlaylistSummary["trackCount"];
  created_at: PlaylistSummary["created_at"];
  updated_at: PlaylistSummary["updated_at"];
};

class PlaylistSummaryFactory extends BaseFactory<
  PlaylistSummary,
  PlaylistSummaryFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistSummary>,
    _options?: PlaylistSummaryFactoryOptions,
  ): PlaylistSummary {
    const created = faker.date.past();
    const updated = faker.date.between({ from: created, to: new Date() });

    const base = {
      id: faker.string.uuid(),
      name: faker.helpers.arrayElement([
        "Sunday spins",
        "Late night",
        "Warm-up set",
        faker.word.noun(),
      ]),
      trackCount: faker.number.int({ min: 0, max: 40 }),
      created_at: created.toISOString(),
      updated_at: updated.toISOString(),
    } satisfies PlaylistSummaryFactoryBase;

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistSummaryFactoryBase,
      typeof base
    > = undefined;

    const factoryBuilt = mergeFactoryAttributes(
      { ...base, private: true },
      attributes,
    );

    return factoryBuilt;
  }

  empty(attributes: Partial<PlaylistSummary> = {}): PlaylistSummary {
    return this.build({
      id: "playlist-empty",
      name: "Empty playlist",
      trackCount: 0,
      created_at: "2026-10-01T00:00:00.000Z",
      updated_at: "2026-10-01T00:00:00.000Z",
      ...attributes,
    });
  }
}

export const playlistSummaryFactory = new PlaylistSummaryFactory();
