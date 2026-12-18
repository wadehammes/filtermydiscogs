import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { LOGIN_DEMO_PUBLIC_CRATE_ID } from "src/constants/publicCrate.constants";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("src/components/PublicCrate/PublicCrateClient.component", () => ({
  PublicCrateClient: jest.fn(() => null),
}));

jest.mock("src/components/StructuredData/JsonLdScript.server", () => ({
  JsonLdScript: () => null,
}));

jest.mock("src/lib/public-share-e2e.server", () => ({
  getE2eDemoPublicShareMetadataResolved: jest.fn(),
}));

jest.mock("src/lib/public-share-metadata.server", () => ({
  buildPublicSharePageMetadata: jest.fn(() => ({ title: "Crate" })),
}));

jest.mock("src/utils/structuredData/buildPublicCrateJsonLd", () => ({
  buildPublicCrateJsonLd: jest.fn(() => ({})),
}));

jest.mock("src/lib/public-crate.server", () => ({
  getPublicCrateForPage: jest.fn(),
  getPublicCrateIdsForStaticGeneration: jest.fn(),
  getPublicCrateMetadataForPage: jest.fn(),
  PUBLIC_CRATE_BUILD_PRERENDER_LIMIT: 11,
}));

type PublicCrateServerModule = typeof import("src/lib/public-crate.server");
type PublicShareE2eModule = typeof import("src/lib/public-share-e2e.server");
type BuildPublicCrateJsonLdModule =
  typeof import("src/utils/structuredData/buildPublicCrateJsonLd");

type PublicCrateClientPageProps = {
  crateId: string;
  initialPublicCrate?: unknown;
  seoSummary?: unknown;
};

const findRouteChildWithProp = (
  node: React.ReactNode,
  prop: string,
): React.ReactElement<{ children: React.ReactElement }> | undefined => {
  for (const child of React.Children.toArray(node)) {
    if (!React.isValidElement(child)) {
      continue;
    }

    const props = child.props as Record<string, unknown>;

    if (prop in props) {
      return child as React.ReactElement<{ children: React.ReactElement }>;
    }

    const nested = findRouteChildWithProp(
      props.children as React.ReactNode | undefined,
      prop,
    );

    if (nested !== undefined) {
      return nested;
    }
  }

  return undefined;
};

const publicCrateClientPropsFromRoute = (
  view: React.ReactElement<{ children?: React.ReactNode }>,
): PublicCrateClientPageProps => {
  const layout = findRouteChildWithProp(view, "omitMainLandmark");

  if (layout === undefined) {
    throw new Error("Expected PublicAuthLayout in crate route tree");
  }

  return layout.props.children.props as PublicCrateClientPageProps;
};

describe("PublicCratePage", () => {
  let generateMetadata: typeof import("src/app/crate/[id]/page").generateMetadata;
  let PublicCratePage: typeof import("src/app/crate/[id]/page").default;
  let publicCrateServer: PublicCrateServerModule;
  let publicShareE2e: PublicShareE2eModule;

  beforeEach(async () => {
    jest.clearAllMocks();

    publicCrateServer = jest.requireMock("src/lib/public-crate.server");
    publicShareE2e = jest.requireMock("src/lib/public-share-e2e.server");

    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockReturnValue(null);
    ({ generateMetadata, default: PublicCratePage } = await import(
      "src/app/crate/[id]/page"
    ));
  });

  it("loads public crate ids for static generation", async () => {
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

  it("builds share metadata from the server crate payload when available", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const payload = crateWithReleasesResponseFactory.build(
      {
        crate: crateFactory.build({
          id: crateId,
          name: "Weekend picks",
          username: "collector",
        }),
        pagination: {
          total: 3,
          page: 1,
          pageSize: 3,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      },
      { releaseCount: 3 },
    );
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(payload);
    const { buildPublicSharePageMetadata } = jest.requireMock<
      typeof import("src/lib/public-share-metadata.server")
    >("src/lib/public-share-metadata.server");

    await generateMetadata({ params: Promise.resolve({ id: crateId }) });

    expect(buildPublicSharePageMetadata).toHaveBeenCalledWith({
      kind: "crate",
      id: crateId,
      resolved: expect.objectContaining({
        name: "Weekend picks",
        username: "collector",
        itemCount: 3,
        facetSummaryLine: expect.any(String),
        facetKeywords: expect.any(Array),
      }),
    });
  });

  it("returns unavailable metadata when share data cannot resolve for a non-demo crate", async () => {
    const crateId = "99999999-9999-9999-9999-999999999999";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(null);
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue(null);
    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockReturnValue(null);

    const metadata = await generateMetadata({
      params: Promise.resolve({ id: crateId }),
    });

    expect(metadata.title).toContain("Public crate unavailable");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("passes server-loaded crate data into the client page", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const initialPublicCrate = crateWithReleasesResponseFactory.build(
      {
        crate: crateFactory.build({
          id: crateId,
          name: "Weekend picks",
          username: "collector",
        }),
        pagination: {
          total: 2,
          page: 1,
          pageSize: 2,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      },
      { releaseCount: 2 },
    );

    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(initialPublicCrate);

    const buildPublicCrateJsonLd =
      jest.requireMock<BuildPublicCrateJsonLdModule>(
        "src/utils/structuredData/buildPublicCrateJsonLd",
      ).buildPublicCrateJsonLd;

    const view = (await PublicCratePage({
      params: Promise.resolve({ id: crateId }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    const clientProps = publicCrateClientPropsFromRoute(view);

    expect(publicCrateServer.getPublicCrateForPage).toHaveBeenCalledWith(
      crateId,
    );
    expect(buildPublicCrateJsonLd).toHaveBeenCalledWith(
      crateId,
      expect.objectContaining({
        name: "Weekend picks",
        username: "collector",
        releaseCount: 2,
        collectionDescription: expect.stringContaining("A collection"),
        facetKeywords: expect.any(Array),
      }),
    );
    expect(clientProps.crateId).toBe(crateId);
    expect(clientProps.initialPublicCrate).toBe(initialPublicCrate);
    expect(clientProps.seoSummary).toEqual(
      expect.objectContaining({
        intro: expect.stringMatching(/A collection (rooted in|centered on)/),
        facetHighlights: expect.objectContaining({
          styles: expect.any(Array),
        }),
      }),
    );
  });

  it("renders the e2e branch without JSON-LD when demo metadata resolves", async () => {
    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockImplementation((kind, id) =>
        kind === "crate" && id === LOGIN_DEMO_PUBLIC_CRATE_ID
          ? { name: "Demo", username: "demo", itemCount: 1 }
          : null,
      );

    const buildPublicCrateJsonLd =
      jest.requireMock<BuildPublicCrateJsonLdModule>(
        "src/utils/structuredData/buildPublicCrateJsonLd",
      ).buildPublicCrateJsonLd;

    const view = (await PublicCratePage({
      params: Promise.resolve({ id: LOGIN_DEMO_PUBLIC_CRATE_ID }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    expect(buildPublicCrateJsonLd).not.toHaveBeenCalled();
    expect(publicCrateClientPropsFromRoute(view).crateId).toBe(
      LOGIN_DEMO_PUBLIC_CRATE_ID,
    );
  });

  it("calls notFound when the server payload loader returns null", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockResolvedValue(null);

    await expect(
      PublicCratePage({ params: Promise.resolve({ id: crateId }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("renders the metadata_only branch without initialPublicCrate or seoSummary", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue({
        crate: { name: "Weekend picks", username: "collector" },
        pagination: { total: 1 },
      });

    const buildPublicCrateJsonLd =
      jest.requireMock<BuildPublicCrateJsonLdModule>(
        "src/utils/structuredData/buildPublicCrateJsonLd",
      ).buildPublicCrateJsonLd;

    const view = (await PublicCratePage({
      params: Promise.resolve({ id: crateId }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    const clientProps = publicCrateClientPropsFromRoute(view);

    expect(buildPublicCrateJsonLd).not.toHaveBeenCalled();
    expect(clientProps.crateId).toBe(crateId);
    expect(clientProps.initialPublicCrate).toBeUndefined();
    expect(clientProps.seoSummary).toBeUndefined();
  });

  it("calls notFound when payload load fails and metadata is missing", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue(null);

    await expect(
      PublicCratePage({ params: Promise.resolve({ id: crateId }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
