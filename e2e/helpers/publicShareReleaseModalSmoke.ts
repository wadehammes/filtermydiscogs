import type { Page } from "@playwright/test";
import {
  closeReleaseModal,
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
  await expectReleaseModalShowsE2eTracklist(page, albumTitle);
  await closeReleaseModal(page);
};
