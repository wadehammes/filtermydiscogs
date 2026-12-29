import { expect, type Page } from "@playwright/test";
import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { PLAYBACK_DOCK_VOLUME_STORAGE_KEY } from "src/constants/storageKeys";
import { PLAYBACK_DOCK_SEEK_SKIP_SECONDS } from "src/utils/playbackEmbedProgress";
import {
  E2E_PLAYBACK_ELAPSED_POLL_TIMEOUT_MS,
  E2E_ROUTE_READY_TIMEOUT_MS,
} from "../e2eTimeouts.constants";

const nowPlayingRegion = (page: Page, options?: { includeHidden?: boolean }) =>
  page.getByRole("region", {
    name: NOW_PLAYING_REGION_LABEL,
    includeHidden: options?.includeHidden ?? false,
  });

export const expectE2ePlaybackDockScrubVisible = async (
  page: Page,
  options?: { includeHidden?: boolean },
) => {
  const nowPlaying = nowPlayingRegion(page, options);

  await expect(nowPlaying).toBeVisible({ timeout: E2E_ROUTE_READY_TIMEOUT_MS });
  await expect(
    nowPlaying.getByTestId("fmdReleaseMiniPlayerDigScrub"),
  ).toBeVisible({
    timeout: E2E_ROUTE_READY_TIMEOUT_MS,
  });
};

export const expectE2ePlaybackDockDigControlsVisible = async (
  page: Page,
  options?: { includeHidden?: boolean },
) => {
  await expectE2ePlaybackDockScrubVisible(page, options);
  await expect(
    nowPlayingRegion(page, options).getByRole("button", {
      name: "Playback volume",
    }),
  ).toBeVisible({
    timeout: E2E_ROUTE_READY_TIMEOUT_MS,
  });
};

export const skipE2ePlaybackDockForward = async (page: Page) => {
  const nowPlaying = nowPlayingRegion(page);

  await nowPlaying
    .getByRole("button", {
      name: `+${PLAYBACK_DOCK_SEEK_SKIP_SECONDS}s`,
      exact: true,
    })
    .click();
};

const playbackDockElapsedSpan = (page: Page) =>
  nowPlayingRegion(page)
    .getByTestId("fmdPlaybackDockTimeLabel")
    .locator("span")
    .first();

export const parsePlaybackDockElapsedLabelSeconds = (label: string): number => {
  const [minutesPart, secondsPart] = label.trim().split(":");

  return Number(minutesPart) * 60 + Number(secondsPart);
};

export const expectE2ePlaybackDockElapsedTime = async (
  page: Page,
  elapsedLabel: string,
) => {
  await expect(playbackDockElapsedSpan(page)).toHaveText(elapsedLabel, {
    timeout: E2E_PLAYBACK_ELAPSED_POLL_TIMEOUT_MS,
  });
};

export const expectE2ePlaybackDockElapsedTimeEventuallyAtLeast = async (
  page: Page,
  elapsedLabel: string,
  options?: { includeHidden?: boolean },
) => {
  const minSeconds = parsePlaybackDockElapsedLabelSeconds(elapsedLabel);

  await expect
    .poll(
      async () =>
        parsePlaybackDockElapsedLabelSeconds(
          await nowPlayingRegion(page, options)
            .getByTestId("fmdPlaybackDockTimeLabel")
            .locator("span")
            .first()
            .innerText(),
        ),
      { timeout: E2E_PLAYBACK_ELAPSED_POLL_TIMEOUT_MS },
    )
    .toBeGreaterThanOrEqual(minSeconds);
};

export const openE2ePlaybackVolumePopover = async (page: Page) => {
  const nowPlaying = nowPlayingRegion(page);

  await nowPlaying
    .getByRole("button", { name: "Playback volume" })
    .click({ timeout: 15_000 });

  await expect(
    page.getByTestId("fmdReleaseMiniPlayerVolumePopover"),
  ).toBeVisible({
    timeout: 15_000,
  });
};

export const commitE2ePlaybackDockLowVolume = async (page: Page) => {
  const slider = page.getByTestId("fmdPlaybackDockVolumeSlider");
  const box = await slider.boundingBox();

  if (!box) {
    throw new Error("Playback dock volume slider is not visible");
  }

  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 2);
};

export const expectE2ePlaybackDockVolumePersistedBelowDefault = async (
  page: Page,
) => {
  await expect
    .poll(
      async () => {
        const stored = await page.evaluate(
          (key) => localStorage.getItem(key),
          PLAYBACK_DOCK_VOLUME_STORAGE_KEY,
        );

        return stored === null ? null : Number(stored);
      },
      { timeout: 15_000 },
    )
    .toBeLessThan(100);
};
