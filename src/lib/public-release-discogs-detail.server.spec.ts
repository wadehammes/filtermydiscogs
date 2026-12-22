import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";

const mockConnection = jest.fn<() => Promise<void>>(() => Promise.resolve());

jest.mock("next/server", () => ({
  connection: () => mockConnection(),
}));

type FetchDiscogsReleaseRecord =
  typeof import("src/lib/fetchDiscogsReleaseRecord.server").fetchDiscogsReleaseRecord;

const mockFetchDiscogsReleaseRecord =
  jest.fn() as jest.MockedFunction<FetchDiscogsReleaseRecord>;

jest.mock("src/lib/fetchDiscogsReleaseRecord.server", () => ({
  fetchDiscogsReleaseRecord: (...args: Parameters<FetchDiscogsReleaseRecord>) =>
    mockFetchDiscogsReleaseRecord(...args),
}));

const mockResolveDiscogsReleaseProxyAuthFromCookies =
  jest.fn<
    () => Promise<{
      useAuthenticatedSession: boolean;
      accessToken?: string;
      accessTokenSecret?: string;
    }>
  >();

jest.mock("src/lib/discogs-release-proxy-auth.server", () => ({
  resolveDiscogsReleaseProxyAuthFromCookies: () =>
    mockResolveDiscogsReleaseProxyAuthFromCookies(),
}));

describe("loadPublicReleaseDiscogsDetailForPage", () => {
  let loadPublicReleaseDiscogsDetailForPage: typeof import("src/lib/public-release-discogs-detail.server").loadPublicReleaseDiscogsDetailForPage;

  beforeEach(async () => {
    jest.resetModules();
    mockConnection.mockClear();
    mockFetchDiscogsReleaseRecord.mockReset();
    mockResolveDiscogsReleaseProxyAuthFromCookies.mockReset();
    mockResolveDiscogsReleaseProxyAuthFromCookies.mockResolvedValue({
      useAuthenticatedSession: false,
    });
    ({ loadPublicReleaseDiscogsDetailForPage } = await import(
      "src/lib/public-release-discogs-detail.server"
    ));
  });

  it("when E2E mock embed is enabled, returns catalog e2e detail without fetching Discogs", async () => {
    process.env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED = "1";
    jest.resetModules();
    ({ loadPublicReleaseDiscogsDetailForPage } = await import(
      "src/lib/public-release-discogs-detail.server"
    ));

    const detail = await loadPublicReleaseDiscogsDetailForPage(
      String(E2E_DISCOGS_RELEASE_ID_ONE),
    );

    expect(detail?.title).toBe(E2E_ALBUM_ONE);
    expect(mockFetchDiscogsReleaseRecord).not.toHaveBeenCalled();
    expect(mockConnection).not.toHaveBeenCalled();

    delete process.env.NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED;
  });

  it("does not call connection when the release id is invalid", async () => {
    await loadPublicReleaseDiscogsDetailForPage("not-a-number");

    expect(mockConnection).not.toHaveBeenCalled();
    expect(mockFetchDiscogsReleaseRecord).not.toHaveBeenCalled();
  });

  it("awaits connection before fetching Discogs release detail", async () => {
    mockFetchDiscogsReleaseRecord.mockResolvedValue({
      release: {
        id: 12_345,
        uri: "https://www.discogs.com/release/12345",
        title: "Test Release",
        artists: [{ name: "Artist" }],
      },
      usedAuthenticatedSession: false,
    });

    const detail = await loadPublicReleaseDiscogsDetailForPage("12345");

    expect(mockConnection).toHaveBeenCalledTimes(1);
    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledTimes(1);
    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        releaseUrl: "https://api.discogs.com/releases/12345",
        useAuthenticatedSession: false,
      }),
    );
    const connectionOrder = mockConnection.mock.invocationCallOrder[0];
    const fetchOrder =
      mockFetchDiscogsReleaseRecord.mock.invocationCallOrder[0];
    if (connectionOrder === undefined || fetchOrder === undefined) {
      throw new Error("expected mock invocation order");
    }
    expect(connectionOrder).toBeLessThan(fetchOrder);
    expect(detail?.title).toBe("Test Release");
  });

  it("passes verified OAuth session cookies through to the release fetch", async () => {
    mockResolveDiscogsReleaseProxyAuthFromCookies.mockResolvedValue({
      useAuthenticatedSession: true,
      accessToken: "token",
      accessTokenSecret: "secret",
    });
    mockFetchDiscogsReleaseRecord.mockResolvedValue({
      release: {
        id: 12_345,
        title: "OAuth Release",
        artists: [{ name: "Artist" }],
      },
      usedAuthenticatedSession: true,
    });

    await loadPublicReleaseDiscogsDetailForPage("12345");

    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        useAuthenticatedSession: true,
        accessToken: "token",
        accessTokenSecret: "secret",
      }),
    );
  });

  it("returns null when Discogs responds with an invalid-token status", async () => {
    const authError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status?: number };
    authError.status = 401;
    mockFetchDiscogsReleaseRecord.mockRejectedValue(authError);

    await expect(
      loadPublicReleaseDiscogsDetailForPage("9441054"),
    ).resolves.toBeNull();
  });

  it("returns null when Discogs responds with 403", async () => {
    const forbidden = new Error("Forbidden") as Error & { status: number };
    forbidden.status = 403;
    mockFetchDiscogsReleaseRecord.mockRejectedValue(forbidden);

    await expect(
      loadPublicReleaseDiscogsDetailForPage("9441054"),
    ).resolves.toBeNull();
  });

  it("rethrows when Discogs responds 500", async () => {
    const upstream = new Error("Discogs API error: 500") as Error & {
      status: number;
    };
    upstream.status = 500;
    mockFetchDiscogsReleaseRecord.mockRejectedValue(upstream);

    await expect(loadPublicReleaseDiscogsDetailForPage("9441054")).rejects.toBe(
      upstream,
    );
  });

  it("returns null when the Discogs fetch times out (AbortError)", async () => {
    const abort = new DOMException("This operation was aborted", "AbortError");
    mockFetchDiscogsReleaseRecord.mockRejectedValue(abort);

    await expect(
      loadPublicReleaseDiscogsDetailForPage("38434212"),
    ).resolves.toBeNull();
  });
});
