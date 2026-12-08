import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  PAGE_DESCRIPTIONS,
  PRIVATE_PAGE_ROBOTS,
  PUBLIC_SHARE_PAGE_ROBOTS,
  siteCanonicalUrl,
  sitePageTitle,
} from "src/constants/siteMetadata";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";

type LoadPublicReleaseDiscogsDetailUncached = (
  releaseId: string,
) => Promise<DiscogsReleaseDetail | null>;

const mockLoadDetail =
  jest.fn() as jest.MockedFunction<LoadPublicReleaseDiscogsDetailUncached>;

jest.mock("src/lib/public-release-discogs-detail.server", () => ({
  loadPublicReleaseDiscogsDetailForPage: (
    ...args: Parameters<LoadPublicReleaseDiscogsDetailUncached>
  ) => mockLoadDetail(...args),
}));

jest.mock("next/navigation", () => {
  const actual =
    jest.requireActual<typeof import("next/navigation")>("next/navigation");

  return {
    ...actual,
    unstable_rethrow: actual.unstable_rethrow,
  };
});

describe("getPublicReleaseMetadataForPage", () => {
  let getPublicReleaseMetadataForPage: typeof import("src/lib/public-release-page-metadata.server").getPublicReleaseMetadataForPage;

  beforeEach(async () => {
    jest.resetModules();
    mockLoadDetail.mockReset();
    ({ getPublicReleaseMetadataForPage } = await import(
      "src/lib/public-release-page-metadata.server"
    ));
  });

  it("returns null when the release loader returns null", async () => {
    mockLoadDetail.mockResolvedValue(null);

    await expect(getPublicReleaseMetadataForPage("123")).resolves.toBeNull();
    expect(mockLoadDetail).toHaveBeenCalledWith("123");
  });

  it("builds title and description from loaded release detail", async () => {
    mockLoadDetail.mockResolvedValue({
      id: 1,
      uri: "https://www.discogs.com/release/1",
      title: "Album",
      artists: [{ name: "A", join: "" }],
      year: 2020,
      labels: [{ name: "L", catno: "CAT1" }],
    });

    const resolved = await getPublicReleaseMetadataForPage("1");

    expect(resolved?.title).toBe("Album");
    expect(resolved?.description).toContain("Album");
    expect(resolved?.description).toContain("A");
    expect(resolved?.description).toContain("2020");
    expect(resolved?.description).toContain("CAT1");
  });
});

describe("resolvePublicReleasePageMetadata", () => {
  let resolvePublicReleasePageMetadata: typeof import("src/lib/public-release-page-metadata.server").resolvePublicReleasePageMetadata;
  let consoleError: jest.SpiedFunction<typeof console.error>;

  beforeEach(async () => {
    jest.resetModules();
    mockLoadDetail.mockReset();
    consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    ({ resolvePublicReleasePageMetadata } = await import(
      "src/lib/public-release-page-metadata.server"
    ));
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it("returns not-found metadata for an invalid release id without loading Discogs", async () => {
    const metadata = await resolvePublicReleasePageMetadata("not-a-number");

    expect(mockLoadDetail).not.toHaveBeenCalled();
    expect(metadata.title).toBe(sitePageTitle("Release not found"));
    expect(metadata.description).toBe(PAGE_DESCRIPTIONS.releaseListenFallback);
    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("returns not-found metadata when the release loader returns null", async () => {
    mockLoadDetail.mockResolvedValue(null);

    const metadata = await resolvePublicReleasePageMetadata("238229");

    expect(mockLoadDetail).toHaveBeenCalledWith("238229");
    expect(metadata.title).toBe(sitePageTitle("Release not found"));
    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("returns indexable metadata when the release loads", async () => {
    mockLoadDetail.mockResolvedValue(
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 238229,
        title: "Ambient Brief",
        artists: [{ name: "Artist" }],
        year: 1998,
        labels: [{ name: "Label", catno: "AMB-1" }],
      }),
    );

    const metadata = await resolvePublicReleasePageMetadata("238229");
    const canonical = siteCanonicalUrl("/release/238229");

    expect(metadata.title).toBe(sitePageTitle("Release: Ambient Brief"));
    expect(metadata.description).toContain("Ambient Brief by Artist");
    expect(metadata.description).toContain("(1998)");
    expect(metadata.description).toContain("AMB-1");
    expect(metadata.robots).toEqual(PUBLIC_SHARE_PAGE_ROBOTS);
    expect(metadata.alternates).toEqual({ canonical });
    expect(metadata.openGraph).toEqual(
      expect.objectContaining({
        url: canonical,
        title: sitePageTitle("Release: Ambient Brief"),
        type: "website",
      }),
    );
    expect(metadata.twitter).toEqual(
      expect.objectContaining({
        card: "summary_large_image",
        title: sitePageTitle("Release: Ambient Brief"),
      }),
    );
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("omits artist and year from the description when the release has neither", async () => {
    const { artists: _artists, ...detail } =
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 238229,
        title: "Untitled",
        year: 0,
        labels: [],
      });

    mockLoadDetail.mockResolvedValue(detail);

    const metadata = await resolvePublicReleasePageMetadata("238229");

    expect(metadata.description).toBe("Untitled · Listen on FilterMyDisco.gs");
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("rethrows a finished-prerender connection() rejection without logging", async () => {
    const prerenderAbort = new Error(
      "During prerendering, `connection()` rejects when the prerender is complete.",
    ) as Error & { digest: string };
    prerenderAbort.digest = "HANGING_PROMISE_REJECTION";
    mockLoadDetail.mockRejectedValue(prerenderAbort);

    await expect(resolvePublicReleasePageMetadata("238229")).rejects.toBe(
      prerenderAbort,
    );
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("rethrows when the prerender rejection is nested as the error cause", async () => {
    const prerenderAbort = new Error(
      "During prerendering, `connection()` rejects when the prerender is complete.",
    ) as Error & { digest: string };
    prerenderAbort.digest = "HANGING_PROMISE_REJECTION";
    mockLoadDetail.mockRejectedValue(
      new Error("wrapped metadata failure", { cause: prerenderAbort }),
    );

    await expect(resolvePublicReleasePageMetadata("238229")).rejects.toBe(
      prerenderAbort,
    );
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("logs a real metadata failure and returns not-found metadata", async () => {
    mockLoadDetail.mockRejectedValue(new Error("discogs down"));

    const metadata = await resolvePublicReleasePageMetadata("238229");

    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(metadata.title).toBe(sitePageTitle("Release not found"));
    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
  });
});
