import { expect, type Page } from "@playwright/test";
import { COLLECTION_RELEASE_COUNT_STATUS_TEST_ID } from "src/constants/collectionGridPagination.constants";

export const collectionReleaseCountStatus = (page: Page) =>
  page.getByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID);

export const expectCollectionReleaseCountAccessibleName = async (
  page: Page,
  accessibleName: string,
) => {
  await expect(collectionReleaseCountStatus(page)).toHaveAccessibleName(
    accessibleName,
    { timeout: 30_000 },
  );
};
