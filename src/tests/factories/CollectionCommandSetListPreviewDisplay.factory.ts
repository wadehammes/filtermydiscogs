import type { useCollectionCommandPalette } from "src/hooks/useCollectionCommandPalette.hook";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { buildCollectionCommandSetListPreviewRows } from "src/utils/collectionCommandSetListReleases";

type PreviewSetListDisplay = NonNullable<
  ReturnType<typeof useCollectionCommandPalette>["previewSetListDisplay"]
>;

type CollectionCommandSetListPreviewDisplayFactoryOptions = {
  releaseId?: number;
};

class CollectionCommandSetListPreviewDisplayFactory extends BaseFactory<
  PreviewSetListDisplay,
  CollectionCommandSetListPreviewDisplayFactoryOptions
> {
  build(
    attributes?: Partial<PreviewSetListDisplay>,
    options?: CollectionCommandSetListPreviewDisplayFactoryOptions,
  ): PreviewSetListDisplay {
    const releaseId = options?.releaseId ?? 42;
    const release = releaseFactory.build({
      id: releaseId,
      basic_information: {
        id: releaseId,
        title: "Peak Hour",
      },
    });
    const setList: CollectionCommandSetListRecommendation =
      collectionCommandSetListRecommendationFactory.forReleaseIds([releaseId]);
    const rows = buildCollectionCommandSetListPreviewRows({
      setList,
      releases: [release],
    });

    return {
      setTitle: setList.setTitle,
      arcSummary: setList.arcSummary,
      pickCount: setList.picks.length,
      rows,
      confidenceNotes: setList.confidenceNotes ?? "",
      ...attributes,
    };
  }
}

export const collectionCommandSetListPreviewDisplayFactory =
  new CollectionCommandSetListPreviewDisplayFactory();
