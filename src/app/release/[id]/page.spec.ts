import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import {
  PAGE_DESCRIPTIONS,
  PRIVATE_PAGE_ROBOTS,
  PUBLIC_SHARE_PAGE_ROBOTS,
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

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: () => null,
}));

jest.mock(
  "src/components/PublicReleasePage/PublicReleasePage.component",
  () => ({
    PublicReleasePage: () => null,
  }),
);

jest.mock("src/components/StructuredData/JsonLdScript.server", () => ({
  JsonLdScript: () => null,
}));

jest.mock("next/navigation", () => {
  const actual =
    jest.requireActual<typeof import("next/navigation")>("next/navigation");

  return {
    ...actual,
    unstable_rethrow: actual.unstable_rethrow,
  };
});

type PublicReleasePageProps = {
  releaseId?: string;
  initialDiscogsReleaseDetail?: DiscogsReleaseDetail;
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

const publicReleasePageFromRoute = (
  view: React.ReactElement<{ children?: React.ReactNode }>,
) => {
  const layout = findRouteChildWithProp(view, "omitMainLandmark");

  if (layout === undefined) {
    throw new Error("Expected PublicAuthLayout in release route tree");
  }

  return layout.props.children.props as PublicReleasePageProps;
};

describe("public release page metadata", () => {
  let generateMetadata: typeof import("src/app/release/[id]/page").generateMetadata;
  let PublicReleaseRoute: typeof import("src/app/release/[id]/page").default;

  beforeEach(async () => {
    jest.resetModules();
    mockLoadDetail.mockReset();
    ({ generateMetadata, default: PublicReleaseRoute } = await import(
      "src/app/release/[id]/page"
    ));
  });

  it("returns indexable metadata for a loaded release", async () => {
    mockLoadDetail.mockResolvedValue(
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 238229,
        title: "Ambient Brief",
      }),
    );

    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "238229" }),
    });

    expect(mockLoadDetail).toHaveBeenCalledWith("238229");
    expect(metadata.title).toBe(sitePageTitle("Release: Ambient Brief"));
    expect(metadata.robots).toEqual(PUBLIC_SHARE_PAGE_ROBOTS);
  });

  it("returns not-found metadata for an invalid release id", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "not-a-number" }),
    });

    expect(mockLoadDetail).not.toHaveBeenCalled();
    expect(metadata.title).toBe(sitePageTitle("Release not found"));
    expect(metadata.description).toBe(PAGE_DESCRIPTIONS.releaseListenFallback);
    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
  });

  it("rethrows a finished-prerender connection() rejection", async () => {
    const prerenderAbort = new Error(
      "During prerendering, `connection()` rejects when the prerender is complete.",
    ) as Error & { digest: string };
    prerenderAbort.digest = "HANGING_PROMISE_REJECTION";
    mockLoadDetail.mockRejectedValue(prerenderAbort);

    await expect(
      generateMetadata({
        params: Promise.resolve({ id: "238229" }),
      }),
    ).rejects.toBe(prerenderAbort);
  });

  it("calls notFound when the release id is invalid", async () => {
    await expect(
      PublicReleaseRoute({
        params: Promise.resolve({ id: "not-a-number" }),
      }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(mockLoadDetail).not.toHaveBeenCalled();
  });

  it("passes the loaded Discogs detail into the public release page", async () => {
    const detail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 238229,
      title: "Ambient Brief",
    });
    mockLoadDetail.mockResolvedValue(detail);

    const view = (await PublicReleaseRoute({
      params: Promise.resolve({ id: "238229" }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    const publicReleaseProps = publicReleasePageFromRoute(view);

    expect(publicReleaseProps.releaseId).toBe("238229");
    expect(publicReleaseProps.initialDiscogsReleaseDetail).toBe(detail);
  });

  it("calls notFound when Discogs returns nothing", async () => {
    mockLoadDetail.mockResolvedValue(null);

    await expect(
      PublicReleaseRoute({
        params: Promise.resolve({ id: "238229" }),
      }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
