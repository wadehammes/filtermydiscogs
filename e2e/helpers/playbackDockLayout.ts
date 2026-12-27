import { expect, type Page } from "@playwright/test";
import { COLLECTION_RELEASE_COUNT_STATUS_TEST_ID } from "src/constants/collectionGridPagination.constants";

const VIEWPORT_BOTTOM_TOLERANCE_PX = 24;

export const expectE2ePlaybackDockPinnedToViewportBottom = async (
  page: Page,
) => {
  const miniPlayer = page.getByTestId("fmdReleaseMiniPlayer");
  await expect(miniPlayer).toBeVisible({ timeout: 15_000 });

  const box = await miniPlayer.boundingBox();
  const viewport = page.viewportSize();
  if (box === null || viewport === null) {
    throw new Error("Expected mini player bounding box and viewport size");
  }

  const dockBottom = box.y + box.height;
  const gapBelowDock = viewport.height - dockBottom;

  expect(gapBelowDock).toBeLessThanOrEqual(VIEWPORT_BOTTOM_TOLERANCE_PX);
  expect(box.y).toBeGreaterThan(viewport.height * 0.45);
};

export const expectE2ePlaybackDockBelowCollectionToolbar = async (
  page: Page,
) => {
  const toolbar = page.getByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID);
  await expect(toolbar).toBeVisible();

  const miniPlayer = page.getByTestId("fmdReleaseMiniPlayer");
  await expect(miniPlayer).toBeVisible({ timeout: 15_000 });

  const toolbarBox = await toolbar.boundingBox();
  const dockBox = await miniPlayer.boundingBox();
  if (toolbarBox === null || dockBox === null) {
    throw new Error("Expected collection toolbar and mini player bounds");
  }

  const toolbarBottom = toolbarBox.y + toolbarBox.height;
  expect(dockBox.y).toBeGreaterThanOrEqual(toolbarBottom - 8);
};
