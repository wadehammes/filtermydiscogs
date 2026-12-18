import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

jest.mock("src/lib/public-crate.server", () => ({
  getPublicCrateForPage: jest.fn(),
  getPublicCrateMetadataForPage: jest.fn(),
}));

jest.mock("src/lib/public-share-e2e.server", () => ({
  getE2eDemoPublicShareMetadataResolved: jest.fn(() => null),
}));

jest.mock("src/lib/public-share-metadata.server", () => ({
  buildPublicSharePageMetadata: jest.fn(() => ({ title: "Crate" })),
}));

describe("public-crate-page.server", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("when e2e demo metadata resolves, returns the e2e load result", async () => {
    const e2eModule = jest.requireMock<
      typeof import("src/lib/public-share-e2e.server")
    >("src/lib/public-share-e2e.server");
    const e2eResolved = {
      name: "Demo crate",
      username: "demo",
      itemCount: 2,
    };
    jest
      .mocked(e2eModule.getE2eDemoPublicShareMetadataResolved)
      .mockReturnValue(e2eResolved);

    const { loadPublicCratePageData, resolvePublicCrateShareMetadataResolved } =
      await import("src/lib/public-crate-page.server");
    const crateId = "11111111-2222-3333-4444-555555555555";
    const loaded = await loadPublicCratePageData(crateId);

    expect(loaded).toEqual({ kind: "e2e", e2eResolved });
    expect(resolvePublicCrateShareMetadataResolved(loaded)).toBe(e2eResolved);
  });

  it("when the full payload loads, resolves share metadata with facet SEO", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    const crateId = "11111111-2222-3333-4444-555555555555";
    const payload = crateWithReleasesResponseFactory.build(
      {
        crate: crateFactory.build({ id: crateId, name: "Jazz picks" }),
      },
      { releaseCount: 2 },
    );
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(payload);

    const { loadPublicCratePageData, resolvePublicCrateShareMetadataResolved } =
      await import("src/lib/public-crate-page.server");
    const loaded = await loadPublicCratePageData(crateId);
    const resolved = resolvePublicCrateShareMetadataResolved(loaded);

    expect(loaded.kind).toBe("full");
    expect(resolved).toEqual(
      expect.objectContaining({
        name: "Jazz picks",
        facetSummaryLine: expect.stringContaining("A collection"),
        facetKeywords: expect.any(Array),
      }),
    );
  });

  it("when pagination is absent, uses release count for facet SEO and metadata", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    const crateId = "11111111-2222-3333-4444-555555555555";
    const built = crateWithReleasesResponseFactory.build(
      {
        crate: crateFactory.build({ id: crateId, name: "No pager" }),
      },
      { releaseCount: 3 },
    );
    const { pagination: _pagination, ...payload } = built;
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(payload);

    const { loadPublicCratePageData, resolvePublicCrateShareMetadataResolved } =
      await import("src/lib/public-crate-page.server");
    const loaded = await loadPublicCratePageData(crateId);

    expect(loaded.kind).toBe("full");
    expect(resolvePublicCrateShareMetadataResolved(loaded)).toEqual(
      expect.objectContaining({ itemCount: 3 }),
    );
  });

  it("when the page payload is missing, returns not_found", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(null);

    const { loadPublicCratePageData } = await import(
      "src/lib/public-crate-page.server"
    );

    await expect(
      loadPublicCratePageData("11111111-2222-3333-4444-555555555555"),
    ).resolves.toEqual({ kind: "not_found" });
  });

  it("when payload load throws but metadata resolves, returns metadata_only", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue({
        crate: { name: "Fallback", username: "collector" },
        pagination: { total: 9 },
      });

    const { loadPublicCratePageData, resolvePublicCrateShareMetadataResolved } =
      await import("src/lib/public-crate-page.server");
    const loaded = await loadPublicCratePageData(crateId);

    expect(loaded.kind).toBe("metadata_only");
    expect(resolvePublicCrateShareMetadataResolved(loaded)).toEqual({
      name: "Fallback",
      username: "collector",
      itemCount: 9,
    });
  });

  it("when payload and metadata fallbacks fail, returns not_found", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockRejectedValue(new Error("still down"));

    const { loadPublicCratePageData, resolvePublicCrateShareMetadataResolved } =
      await import("src/lib/public-crate-page.server");
    const loaded = await loadPublicCratePageData(crateId);

    expect(loaded).toEqual({ kind: "not_found" });
    expect(resolvePublicCrateShareMetadataResolved(loaded)).toBeNull();
  });

  it("resolvePublicCratePageMetadata returns unavailable metadata when share metadata is missing", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(null);
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue(null);

    const { resolvePublicCratePageMetadata } = await import(
      "src/lib/public-crate-page.server"
    );

    const metadata = await resolvePublicCratePageMetadata(
      "99999999-9999-9999-9999-999999999999",
    );

    expect(metadata.title).toContain("Public crate unavailable");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("resolvePublicCratePageMetadata builds share page metadata", async () => {
    const publicCrateServer = jest.requireMock<
      typeof import("src/lib/public-crate.server")
    >("src/lib/public-crate.server");
    const metadataModule = jest.requireMock<
      typeof import("src/lib/public-share-metadata.server")
    >("src/lib/public-share-metadata.server");
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(
        crateWithReleasesResponseFactory.build(
          { crate: crateFactory.build({ id: crateId, name: "Share crate" }) },
          { releaseCount: 1 },
        ),
      );

    const { resolvePublicCratePageMetadata } = await import(
      "src/lib/public-crate-page.server"
    );

    await resolvePublicCratePageMetadata(crateId);

    expect(metadataModule.buildPublicSharePageMetadata).toHaveBeenCalledWith({
      kind: "crate",
      id: crateId,
      resolved: expect.objectContaining({ name: "Share crate" }),
    });
  });
});
