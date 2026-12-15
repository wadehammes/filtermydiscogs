import type { Page } from "@playwright/test";
import {
  closeReleaseModal,
  expectPublicReleaseModalInPlaybackOverlayPortal,
  expectReleaseModalShowsE2eTracklist,
} from "./releaseModal";

export const runPublicShareReleaseModalSmoke = async (
  page: Page,
  {
    albumTitle,
    openModal,
  }: {
    albumTitle: string;
    openModal: () => Promise<void>;
  },
) => {
  await openModal();
  await expectPublicReleaseModalInPlaybackOverlayPortal(page);
  await expectReleaseModalShowsE2eTracklist(page, albumTitle);
  await closeReleaseModal(page);
};
