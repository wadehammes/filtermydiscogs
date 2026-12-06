import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import {
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_TWO,
} from "src/tests/msw/e2eSession.constants";

const E2E_SET_LIST_RELEASE_IDS = [
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_TWO,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_TWO,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_TWO,
] as const;

export const buildE2eCollectionCommandSetListResponse = () => ({
  mode: "setList" as const,
  setList: collectionCommandSetListRecommendationFactory.forReleaseIds(
    [...E2E_SET_LIST_RELEASE_IDS],
    {
      setTitle: "E2E club set",
      arcSummary: "Warm-up to peak",
      suggestedCrateName: "E2E set",
    },
  ),
});
