import { beforeEach, describe, expect, it, jest } from "@jest/globals";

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
      "11111111-2222-3333-4444-555555555555",
    ]);
    mockGetPublicPlaylistIds.mockResolvedValue([
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
      "a1b2c3d4-e5f6-4789-a012-3456789abcde",
    ]);
  });

  it("merges marketing, crate, and playlist entries and drops the build placeholder playlist id", async () => {
    const { default: sitemap } = await import("src/app/sitemap");
    const entries = await sitemap();

    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain("https://www.filtermydisco.gs/faq");
    expect(urls).toContain(
      "https://www.filtermydisco.gs/crate/11111111-2222-3333-4444-555555555555",
    );
    expect(urls).toContain(
      "https://www.filtermydisco.gs/playlist/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    );
    expect(
      urls.filter((url) =>
        url.includes("a1b2c3d4-e5f6-4789-a012-3456789abcde"),
      ),
    ).toHaveLength(0);
  });
});
