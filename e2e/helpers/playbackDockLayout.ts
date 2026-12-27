import { expect, type Page } from "@playwright/test";

const VIEWPORT_BOTTOM_TOLERANCE_PX = 24;

export const expectE2ePlaybackDockPinnedToViewportBottom = async (
  page: Page,
) => {
  const miniPlayer = page.getByTestId("fmdReleaseMiniPlayer");
  await expect(miniPlayer).toBeVisible({ timeout: 15_000 });

  const box = await miniPlayer.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();

  const dockBottom = box!.y + box!.height;
  const gapBelowDock = viewport!.height - dockBottom;

  expect(gapBelowDock).toBeLessThanOrEqual(VIEWPORT_BOTTOM_TOLERANCE_PX);
  expect(box!.y).toBeGreaterThan(viewport!.height * 0.45);
};

export const expectE2eNoInScrollPlaybackDock = async (page: Page) => {
  await expect(page.getByTestId("fmdPlaybackPageInScrollDock")).toHaveCount(0);
};
