import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { LOGIN_DEMO_PUBLIC_CRATE_ID } from "src/constants/publicCrate.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_ID } from "src/constants/publicPlaylist.constants";

const mockGetPublicCrateIds = jest.fn<() => Promise<string[]>>();
const mockGetPublicPlaylistIds = jest.fn<() => Promise<string[]>>();

jest.mock("next/cache", () => ({
  cacheLife: jest.fn(),
  cacheTag: jest.fn(),
}));

jest.mock("src/lib/public-crate.server", () => ({
  getPublicCrateIdsForStaticGeneration: () => mockGetPublicCrateIds(),
}));

jest.mock("src/lib/public-playlist.server", () => ({
  getPublicPlaylistIdsForStaticGeneration: () => mockGetPublicPlaylistIds(),
}));

describe("sitemap", () => {
  beforeEach(() => {
    mockGetPublicCrateIds.mockResolvedValue([
      "cccccccc-cccc-cccc-cccc-cccccccccccc",
      LOGIN_DEMO_PUBLIC_CRATE_ID,
    ]);
    mockGetPublicPlaylistIds.mockResolvedValue([
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      LOGIN_DEMO_PUBLIC_PLAYLIST_ID,
    ]);
  });

  it("merges marketing, crate, and playlist entries and drops E2E demo share ids", async () => {
    const { default: sitemap } = await import("src/app/sitemap");
    const entries = await sitemap();

    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain("https://www.filtermydisco.gs/faq");
    expect(urls).toContain(
      "https://www.filtermydisco.gs/crate/cccccccc-cccc-cccc-cccc-cccccccccccc",
    );
    expect(urls).toContain(
      "https://www.filtermydisco.gs/playlist/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    );
    expect(urls).not.toContain(
      `https://www.filtermydisco.gs/crate/${LOGIN_DEMO_PUBLIC_CRATE_ID}`,
    );
    expect(urls).not.toContain(
      `https://www.filtermydisco.gs/playlist/${LOGIN_DEMO_PUBLIC_PLAYLIST_ID}`,
    );
  });
});
