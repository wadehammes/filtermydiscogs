import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { buildCollectionCommandSetListPreviewRows } from "src/utils/collectionCommandSetListReleases";

describe("buildCollectionCommandSetListPreviewRows", () => {
  it("when release has cover art, includes cover image url on preview rows", () => {
    const release = releaseFactory.build({
      id: 42,
      basic_information: {
        id: 42,
        title: "Peak Hour",
        thumb: "https://example.com/thumb.jpg",
        cover_image: "https://example.com/cover.jpg",
      },
    });
    const setList = collectionCommandSetListRecommendationFactory.forReleaseIds(
      [42],
    );

    const rows = buildCollectionCommandSetListPreviewRows({
      setList,
      releases: [release],
    });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.coverImageUrl).toBe("https://example.com/cover.jpg");
    expect(rows[0]?.coverImageAlt).toBe("Peak Hour");
    expect(rows[0]?.instanceId).toBe(release.instance_id);
  });
});
