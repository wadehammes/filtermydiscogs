import { describe, expect, it } from "@jest/globals";
import {
  buildMarketingSitemapEntries,
  buildPublicCrateSitemapEntries,
  buildPublicPlaylistSitemapEntries,
} from "src/lib/buildSitemapEntries.server";

describe("buildSitemapEntries", () => {
  const lastModified = new Date("2026-01-01T00:00:00.000Z");

  it("emits canonical URLs for every indexable marketing route including contact", () => {
    const entries = buildMarketingSitemapEntries(lastModified);

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://www.filtermydisco.gs",
      "https://www.filtermydisco.gs/about",
      "https://www.filtermydisco.gs/contact",
      "https://www.filtermydisco.gs/faq",
      "https://www.filtermydisco.gs/for-agents",
      "https://www.filtermydisco.gs/legal",
    ]);
  });

  it("emits public crate sitemap rows with weekly change frequency", () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const entries = buildPublicCrateSitemapEntries([crateId], lastModified);

    expect(entries).toEqual([
      {
        url: `https://www.filtermydisco.gs/crate/${crateId}`,
        lastModified,
        changeFrequency: "weekly",
        priority: 0.6,
      },
    ]);
  });

  it("when lastModified is omitted, defaults to the current time", () => {
    const before = Date.now();
    const entries = buildMarketingSitemapEntries();
    const after = Date.now();

    const lastModified = entries[0]?.lastModified;
    expect(lastModified).toBeInstanceOf(Date);
    const modified = lastModified instanceof Date ? lastModified.getTime() : 0;
    expect(modified).toBeGreaterThanOrEqual(before);
    expect(modified).toBeLessThanOrEqual(after);
    expect(
      buildPublicCrateSitemapEntries(["crate-id"])[0]?.lastModified,
    ).toBeInstanceOf(Date);
    expect(
      buildPublicPlaylistSitemapEntries(["playlist-id"])[0]?.lastModified,
    ).toBeInstanceOf(Date);
  });

  it("emits public playlist sitemap rows with weekly change frequency", () => {
    const playlistId = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
    const entries = buildPublicPlaylistSitemapEntries(
      [playlistId],
      lastModified,
    );

    expect(entries).toEqual([
      {
        url: `https://www.filtermydisco.gs/playlist/${playlistId}`,
        lastModified,
        changeFrequency: "weekly",
        priority: 0.6,
      },
    ]);
  });
});
