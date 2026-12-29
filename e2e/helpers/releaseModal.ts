import { expect, type Locator, type Page } from "@playwright/test";
import { RELEASE_TRACKLIST_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  e2eTrackPlayButtonLabel,
  e2eTrackPlayButtonLabelB,
} from "src/tests/msw/e2eReleaseDetailData";
import { E2E_ROUTE_READY_TIMEOUT_MS } from "../e2eTimeouts.constants";

const waitForReleaseDetailFetch = (page: Page) =>
  page.waitForResponse(
    (response) => {
      try {
        const url = new URL(response.url());
        return (
          url.pathname.startsWith("/api/release/") &&
          response.request().method() === "GET" &&
          response.ok()
        );
      } catch {
        return false;
      }
    },
    { timeout: E2E_ROUTE_READY_TIMEOUT_MS },
  );

const waitForPublicShareReleaseDetailFetch = (page: Page) =>
  page.waitForResponse(
    (response) => {
      try {
        const url = new URL(response.url());
        return (
          url.pathname.startsWith("/api/release/") &&
          response.request().method() === "GET" &&
          url.searchParams.get("publicShare") === "1" &&
          response.ok()
        );
      } catch {
        return false;
      }
    },
    { timeout: E2E_ROUTE_READY_TIMEOUT_MS },
  );

export const releaseModal = (page: Page) => page.getByTestId("fmdReleaseModal");

export const publicReleaseModal = (page: Page) =>
  page.getByTestId("fmdPublicReleaseModal");

export const openReleaseModalFromCard = async (
  page: Page,
  card: Locator,
  albumTitle: string,
) => {
  await openReleaseModalByTitle(page, albumTitle, card);
};

export const openReleaseModalByTitle = async (
  page: Page,
  albumTitle: string,
  root: Locator | Page = page,
) => {
  const releaseDetailLoaded = waitForReleaseDetailFetch(page);
  await root
    .getByRole("button", { name: `Open release details for ${albumTitle}` })
    .click();
  await expect(releaseModal(page)).toBeVisible();
  await releaseDetailLoaded;
};

export const openPublicReleaseModalByTitle = async (
  page: Page,
  albumTitle: string,
  root: Locator | Page = page,
) => {
  const releaseDetailLoaded = waitForPublicShareReleaseDetailFetch(page);
  await root
    .getByRole("button", { name: `Open release details for ${albumTitle}` })
    .click();
  await expect(publicReleaseModal(page)).toBeVisible();
  await releaseDetailLoaded;
};

export const openPublicReleaseModalByArtwork = async (
  page: Page,
  albumTitle: string,
  root: Locator | Page = page,
) => {
  const releaseDetailLoaded = waitForPublicShareReleaseDetailFetch(page);
  await root.getByRole("button", { name: `Open ${albumTitle}` }).click();
  await expect(publicReleaseModal(page)).toBeVisible();
  await releaseDetailLoaded;
};

export const expectReleaseModalShowsE2eTracklist = async (
  page: Page,
  albumTitle: string,
) => {
  await expect(
    page.getByRole("list", { name: RELEASE_TRACKLIST_LABEL }),
  ).toBeVisible({
    timeout: E2E_ROUTE_READY_TIMEOUT_MS,
  });
  await expect(
    page.getByRole("button", { name: e2eTrackPlayButtonLabel(albumTitle) }),
  ).toBeVisible({
    timeout: E2E_ROUTE_READY_TIMEOUT_MS,
  });
  await expect(
    page.getByRole("button", { name: e2eTrackPlayButtonLabelB(albumTitle) }),
  ).toBeVisible({
    timeout: E2E_ROUTE_READY_TIMEOUT_MS,
  });
};

export const addAllPlayableTracksToQueueFromReleaseModal = async (
  page: Page,
) => {
  const trigger = page.getByTestId("fmdReleaseTracklistAddAllButton");
  await expect(trigger).toBeEnabled();
  await trigger.click();
  const panel = page.getByTestId("fmdReleaseTracklistAddAllMenuPanel");
  await expect(panel).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
};

export const closeReleaseModal = async (page: Page) => {
  await page.keyboard.press("Escape");
  await expect(releaseModal(page)).toBeHidden({
    timeout: 15_000,
  });
};

export const closeReleaseModalWithOpenCrateMenu = async (
  page: Page,
  modal: Locator,
) => {
  await page.keyboard.press("Escape");
  await modal.getByRole("button", { name: "Close modal" }).click();
  await expect(releaseModal(page)).toBeHidden({
    timeout: 15_000,
  });
};

export const openSimilarReleaseFromModal = async (
  page: Page,
  similarTitle: string,
) => {
  const modal = releaseModal(page);
  const similarOpenButton = modal.getByRole("button", {
    name: `Open ${similarTitle} details`,
  });
  await expect(similarOpenButton).toBeVisible();

  const releaseDetailLoaded = waitForReleaseDetailFetch(page).catch(
    () => undefined,
  );

  await similarOpenButton.click();
  await expect(releaseModal(page)).toBeVisible();
  await Promise.race([
    expectReleaseModalShowsE2eTracklist(page, similarTitle),
    releaseDetailLoaded,
  ]);
  await expectReleaseModalShowsE2eTracklist(page, similarTitle);
};
