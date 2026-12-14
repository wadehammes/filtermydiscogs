import { beforeEach, describe, expect, it, jest } from "@jest/globals";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(),
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("src/components/PublicCrate/PublicCrateClient.component", () => ({
  PublicCrateClient: () => null,
}));

jest.mock("src/components/StructuredData/JsonLdScript.server", () => ({
  JsonLdScript: () => null,
}));

jest.mock("src/lib/api-helpers", () => ({
  fetchPublicCrateMetadata: jest.fn(),
}));

jest.mock("src/lib/public-share-e2e.server", () => ({
  getE2eDemoPublicShareMetadataResolved: jest.fn(),
  shouldNotFoundPublicSharePage: jest.fn(),
}));

jest.mock("src/lib/public-share-metadata.server", () => ({
  buildPublicSharePageMetadata: jest.fn(),
}));

jest.mock("src/utils/structuredData/buildPublicCrateJsonLd", () => ({
  buildPublicCrateJsonLd: jest.fn(),
}));

jest.mock("src/lib/public-crate.server", () => ({
  getPublicCrateIdsForStaticGeneration: jest.fn(),
  getPublicCrateMetadataForPage: jest.fn(),
  PUBLIC_CRATE_BUILD_PRERENDER_LIMIT: 11,
}));

type PublicCrateServerModule = typeof import("src/lib/public-crate.server");

describe("PublicCratePage generateStaticParams", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads public crate ids for static generation", async () => {
    const publicCrateServer = jest.requireMock<PublicCrateServerModule>(
      "src/lib/public-crate.server",
    );
    jest
      .mocked(publicCrateServer.getPublicCrateIdsForStaticGeneration)
      .mockResolvedValue(["11111111-2222-3333-4444-555555555555"]);

    const { generateStaticParams } = await import("src/app/crate/[id]/page");

    await expect(generateStaticParams()).resolves.toEqual([
      { id: "11111111-2222-3333-4444-555555555555" },
    ]);
    expect(
      publicCrateServer.getPublicCrateIdsForStaticGeneration,
    ).toHaveBeenCalledWith(
      publicCrateServer.PUBLIC_CRATE_BUILD_PRERENDER_LIMIT,
    );
  });
});
