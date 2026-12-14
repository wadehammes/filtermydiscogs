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
};

const publicCrateClientPropsFromRoute = (
  view: React.ReactElement<{ children?: React.ReactNode }>,
): PublicCrateClientPageProps => {
  const layout = React.Children.toArray(view.props.children).find(
    (child): child is React.ReactElement<{ children: React.ReactElement }> =>
      React.isValidElement(child) &&
      typeof child.props === "object" &&
      child.props !== null &&
      "omitMainLandmark" in child.props,
  );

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

  it("builds share metadata from the cached metadata loader", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue({
        crate: { name: "Weekend picks", username: "collector" },
        pagination: { total: 3 },
      });
    const { buildPublicSharePageMetadata } = jest.requireMock<
      typeof import("src/lib/public-share-metadata.server")
    >("src/lib/public-share-metadata.server");

    await generateMetadata({ params: Promise.resolve({ id: crateId }) });

    expect(buildPublicSharePageMetadata).toHaveBeenCalledWith({
      kind: "crate",
      id: crateId,
      resolved: {
        name: "Weekend picks",
        username: "collector",
        itemCount: 3,
      },
    });
  });

  it("calls notFound when metadata cannot resolve for a non-demo crate", async () => {
    const crateId = "99999999-9999-9999-9999-999999999999";
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue(null);
    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockReturnValue(null);

    await expect(
      generateMetadata({ params: Promise.resolve({ id: crateId }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("passes server-loaded crate data into the client page", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const initialPublicCrate = crateWithReleasesResponseFactory.build({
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
    });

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
    expect(buildPublicCrateJsonLd).toHaveBeenCalledWith(crateId, {
      name: "Weekend picks",
      username: "collector",
      releaseCount: 2,
    });
    expect(clientProps.crateId).toBe(crateId);
    expect(clientProps.initialPublicCrate).toBe(initialPublicCrate);
  });

  it("skips server payload load for the login demo crate", async () => {
    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockImplementation((kind, id) =>
        kind === "crate" && id === LOGIN_DEMO_PUBLIC_CRATE_ID
          ? { name: "Demo", username: "demo", itemCount: 1 }
          : null,
      );

    const view = (await PublicCratePage({
      params: Promise.resolve({ id: LOGIN_DEMO_PUBLIC_CRATE_ID }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    expect(publicCrateServer.getPublicCrateForPage).not.toHaveBeenCalled();

    const clientProps = publicCrateClientPropsFromRoute(view);
    expect(clientProps.crateId).toBe(LOGIN_DEMO_PUBLIC_CRATE_ID);
    expect(clientProps.initialPublicCrate).toBeUndefined();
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

  it("renders without SSR data when payload load fails but metadata resolves", async () => {
    const crateId = "11111111-2222-3333-4444-555555555555";
    const loadError = new Error("database unavailable");
    jest
      .mocked(publicCrateServer.getPublicCrateForPage)
      .mockRejectedValue(loadError);
    jest
      .mocked(publicCrateServer.getPublicCrateMetadataForPage)
      .mockResolvedValue({
        crate: { name: "Weekend picks", username: "collector" },
        pagination: { total: 1 },
      });

    const view = (await PublicCratePage({
      params: Promise.resolve({ id: crateId }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    const clientProps = publicCrateClientPropsFromRoute(view);
    expect(clientProps.crateId).toBe(crateId);
    expect(clientProps.initialPublicCrate).toBeUndefined();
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
