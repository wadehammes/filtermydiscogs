import { expect, type Page } from "@playwright/test";
import { COLLECTION_RELEASE_COUNT_STATUS_TEST_ID } from "src/constants/collectionGridPagination.constants";
import { E2E_ROUTE_READY_TIMEOUT_MS } from "../e2eTimeouts.constants";

export const collectionReleaseCountStatus = (page: Page) =>
  page.getByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID);

export const expectCollectionReleaseCountAccessibleName = async (
  page: Page,
  accessibleName: string,
) => {
  await expect(collectionReleaseCountStatus(page)).toHaveAccessibleName(
    accessibleName,
    { timeout: E2E_ROUTE_READY_TIMEOUT_MS },
  );
};
