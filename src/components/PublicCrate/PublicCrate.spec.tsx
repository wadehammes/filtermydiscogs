import { beforeEach, describe, expect, it } from "@jest/globals";
import { AuthenticatedProvidersGate } from "src/components/AuthenticatedProvidersGate.component";
import {
  buildPublicCratePagination,
  PublicCratePageObject,
} from "src/components/PublicCrate/PublicCrate.po";
import { PublicCrateClient } from "src/components/PublicCrate/PublicCrateClient.component";
import {
  PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
  PUBLIC_SHARED_CRATE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { publicShareUnavailableLoginFeature } from "src/constants/publicShareUnavailable.constants";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  TestProviders,
  testUnauthenticatedAuthState,
} from "src/tests/utils/testProviders";
import { buildPublicCrateSeoSummary } from "src/utils/buildPublicCrateFacetSummary";
import { render, screen, waitFor } from "test-utils";

jest.mock("src/api/urls");

let po: PublicCratePageObject;

describe("PublicCrateClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    po = new PublicCratePageObject();
  });

  it("when initialPublicCrate is provided, renders the crate heading without a loading flash", () => {
    const crate = crateFactory.build({
      id: po.crateId,
      name: "SSR crate",
      private: false,
    });
    const releases = releaseFactory.buildList(1);
    const initialPublicCrate = crateWithReleasesResponseFactory.withReleases(
      crate,
      releases,
      {
        pagination: buildPublicCratePagination(releases.length),
      },
    );

    po.renderPublicCrate(po.crateId, { initialPublicCrate });

    expect(
      screen.getByRole("heading", { level: 1, name: "SSR crate" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Loading crate...")).not.toBeInTheDocument();
    expect(po.mockApi.publicCrate).not.toHaveBeenCalled();
  });

  it("loads a public crate via the public API without touching the collection API", async () => {
    const crate = crateFactory.build({
      id: po.crateId,
      name: "Gig crate",
      private: false,
    });
    const releases = releaseFactory.buildList(2);
    const payload = crateWithReleasesResponseFactory.withReleases(
      crate,
      releases,
      {
        pagination: buildPublicCratePagination(releases.length),
      },
    );

    po.mockApi.publicCrate.mockResolvedValueOnce(payload);

    po.renderPublicCrate();
    expect(screen.getByText("Loading crate...")).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Gig crate" }),
      ).toBeInTheDocument();
    });

    expect(po.mockApi.publicCrate).toHaveBeenCalledWith(po.crateId);
    expect(po.mockApi.discogsCollection).not.toHaveBeenCalled();
    expect(screen.queryByText("Loading crate...")).not.toBeInTheDocument();
    expect(
      screen.getByRole("main", { name: PUBLIC_SHARED_CRATE_MAIN_LABEL }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Releases in crate" }),
    ).toBeInTheDocument();
  });

  it("settles after one fetch when mounted through the logged-out public crate gate", async () => {
    const crate = crateFactory.build({
      id: po.crateId,
      name: "Shared picks",
      private: false,
    });
    const releases = releaseFactory.buildList(1);
    po.mockApi.publicCrate.mockResolvedValueOnce(
      crateWithReleasesResponseFactory.withReleases(crate, releases, {
        pagination: buildPublicCratePagination(releases.length),
      }),
    );

    po.setPathname(`/crate/${po.crateId}`);

    render(
      <AuthenticatedProvidersGate>
        <PublicCrateClient crateId={po.crateId} />
      </AuthenticatedProvidersGate>,
      {
        wrapper: ({ children }) => (
          <TestProviders
            authInitialState={testUnauthenticatedAuthState}
            includeCollectionSync={false}
          >
            {children}
          </TestProviders>
        ),
      },
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Shared picks" }),
      ).toBeInTheDocument();
    });

    expect(po.mockApi.publicCrate).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId("fmdPublicSharePlaybackShell"),
    ).toBeInTheDocument();
    expect(screen.getAllByTestId("fmdPlaybackProvidersShell")).toHaveLength(1);
  });

  it("keeps loaded crate visible after auth check clears user-scoped queries", async () => {
    const crate = crateFactory.build({
      id: po.crateId,
      name: "Unfiltered 003",
      private: false,
    });
    const releases = releaseFactory.buildList(1);
    const payload = crateWithReleasesResponseFactory.withReleases(
      crate,
      releases,
      {
        pagination: buildPublicCratePagination(releases.length),
      },
    );

    let resolveAuth!: (
      value: ReturnType<typeof authStatusFactory.unauthenticated>,
    ) => void;
    po.mockApi.checkAuth.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveAuth = resolve;
      }),
    );
    po.mockApi.publicCrate.mockResolvedValueOnce(payload);

    po.setPathname(`/crate/${po.crateId}`);

    render(
      <AuthenticatedProvidersGate>
        <PublicCrateClient crateId={po.crateId} />
      </AuthenticatedProvidersGate>,
      {
        wrapper: ({ children }) => (
          <TestProviders
            skipInitialAuthCheck={false}
            includeCollectionSync={false}
          >
            {children}
          </TestProviders>
        ),
      },
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: "Unfiltered 003" }),
      ).toBeInTheDocument();
    });

    resolveAuth(authStatusFactory.unauthenticated());

    await waitFor(() => {
      expect(po.mockApi.checkAuth).toHaveBeenCalled();
    });

    expect(
      screen.getByRole("heading", { level: 1, name: "Unfiltered 003" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Loading crate...")).not.toBeInTheDocument();
    expect(po.mockApi.publicCrate).toHaveBeenCalledTimes(1);
  });

  it("when seoSummary is provided, renders the about-this-crate facet panel", () => {
    const crate = crateFactory.build({
      id: po.crateId,
      name: "Facet crate",
      private: false,
    });
    const releases = releaseFactory.buildList(2);
    const initialPublicCrate = crateWithReleasesResponseFactory.withReleases(
      crate,
      releases,
      {
        pagination: buildPublicCratePagination(releases.length),
      },
    );
    const seoSummary = buildPublicCrateSeoSummary({
      crateName: crate.name,
      username: "collector",
      totalReleaseCount: releases.length,
      releases,
    });

    po.renderPublicCrate(po.crateId, { initialPublicCrate, seoSummary });

    expect(
      screen.getByRole("heading", { name: "About this crate" }),
    ).toBeInTheDocument();
    expect(screen.getByText(seoSummary.intro)).toBeInTheDocument();
    if (seoSummary.facetKeywords[0]) {
      expect(screen.getByText(seoSummary.facetKeywords[0])).toBeInTheDocument();
    }
  });

  it("shows a not-found state when the public crate API fails", async () => {
    po.mockApi.publicCrate.mockRejectedValueOnce(
      new Error("Crate not found or is private"),
    );

    po.renderPublicCrate();

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: "This crate isn't available",
        }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByRole("main", {
        name: PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See a public crate example" }),
    ).toHaveAttribute("href", expect.stringContaining("/crate/"));
    expect(
      screen.getByTestId("fmdPublicShareUnavailableFeatureCard-crate"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: publicShareUnavailableLoginFeature("crate").title,
      }),
    ).toBeInTheDocument();
  });
});
