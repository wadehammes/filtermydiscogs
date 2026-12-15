import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { DISCOGS_THROTTLE_CALLERS } from "src/constants/discogsThrottleCaller.constants";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { getMockedModule } from "src/tests/mocks/getMockedExport";

const mockRunWithDiscogsThrottleCaller = jest.fn(
  async (_caller: unknown, work: () => Promise<unknown>) => work(),
);

jest.mock("src/lib/discogs-throttle-caller", () => ({
  runWithDiscogsThrottleCaller: (
    caller: unknown,
    work: () => Promise<unknown>,
  ) => mockRunWithDiscogsThrottleCaller(caller, work),
}));

jest.mock("src/services/discogs-oauth.service", () => ({
  discogsOAuthService: {
    makeAuthenticatedRequest: jest.fn(),
    makeConsumerRequest: jest.fn(),
  },
}));

type MockDiscogsOAuthService = {
  makeAuthenticatedRequest: jest.MockedFunction<
    (
      url: string,
      method?: string,
      oauthToken?: string,
      oauthTokenSecret?: string,
    ) => Promise<unknown>
  >;
  makeConsumerRequest: jest.MockedFunction<
    (url: string, method?: string) => Promise<unknown>
  >;
};

const mockDiscogsOAuthService = getMockedModule<{
  discogsOAuthService: MockDiscogsOAuthService;
}>("src/services/discogs-oauth.service").discogsOAuthService;

const RELEASE_URL = "https://api.discogs.com/releases/7564990";
const TOKENS = { accessToken: "access", accessTokenSecret: "secret" };

describe("fetchDiscogsReleaseRecord", () => {
  let fetchDiscogsReleaseRecord: typeof import("src/lib/fetchDiscogsReleaseRecord.server").fetchDiscogsReleaseRecord;
  let fetchDiscogsReleaseRecordForPublicShare: typeof import("src/lib/fetchDiscogsReleaseRecord.server").fetchDiscogsReleaseRecordForPublicShare;

  beforeAll(async () => {
    ({ fetchDiscogsReleaseRecord, fetchDiscogsReleaseRecordForPublicShare } =
      await import("src/lib/fetchDiscogsReleaseRecord.server"));
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("when throttleCaller is set, runs the fetch inside the Discogs throttle caller scope", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    mockDiscogsOAuthService.makeConsumerRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: false,
        throttleCaller: DISCOGS_THROTTLE_CALLERS.apiRelease,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: false,
    });

    expect(mockRunWithDiscogsThrottleCaller).toHaveBeenCalledWith(
      DISCOGS_THROTTLE_CALLERS.apiRelease,
      expect.any(Function),
    );
  });

  it("when OAuth succeeds on the first attempt, marks usedAuthenticatedSession true", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: true,
        ...TOKENS,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: true,
    });

    expect(mockDiscogsOAuthService.makeConsumerRequest).not.toHaveBeenCalled();
  });

  it("when authenticated Discogs returns 404, falls back to consumer credentials", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    const notFoundError = new Error(
      "That release does not exist or may have been deleted.",
    ) as Error & { status: number };
    notFoundError.status = 404;
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockRejectedValue(
      notFoundError,
    );
    mockDiscogsOAuthService.makeConsumerRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: true,
        ...TOKENS,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: false,
    });

    expect(mockDiscogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      RELEASE_URL,
      "GET",
    );
  });

  it("when authenticated Discogs returns 401, falls back to consumer credentials", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockRejectedValue(
      unauthorizedError,
    );
    mockDiscogsOAuthService.makeConsumerRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: true,
        ...TOKENS,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: false,
    });

    expect(mockDiscogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      RELEASE_URL,
      "GET",
    );
  });

  it("when authenticated Discogs returns 403, falls back to consumer credentials", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    const forbiddenError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    forbiddenError.status = 403;
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockRejectedValue(
      forbiddenError,
    );
    mockDiscogsOAuthService.makeConsumerRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: true,
        ...TOKENS,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: false,
    });

    expect(mockDiscogsOAuthService.makeConsumerRequest).toHaveBeenCalledWith(
      RELEASE_URL,
      "GET",
    );
  });

  it("when authenticated Discogs returns 500, does not fall back to consumer credentials", async () => {
    const upstreamError = new Error("Discogs API error: 500") as Error & {
      status: number;
    };
    upstreamError.status = 500;
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockRejectedValue(
      upstreamError,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: true,
        ...TOKENS,
      }),
    ).rejects.toMatchObject({ status: 500 });

    expect(mockDiscogsOAuthService.makeConsumerRequest).not.toHaveBeenCalled();
  });

  it("when authenticated Discogs returns 404 and consumer also fails, rethrows consumer error", async () => {
    const notFoundError = new Error(
      "That release does not exist or may have been deleted.",
    ) as Error & { status: number };
    notFoundError.status = 404;
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockRejectedValue(
      notFoundError,
    );
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      notFoundError,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: true,
        ...TOKENS,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("uses consumer credentials when the session is not authenticated", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    mockDiscogsOAuthService.makeConsumerRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecord({
        releaseUrl: RELEASE_URL,
        useAuthenticatedSession: false,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: false,
    });

    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).not.toHaveBeenCalled();
  });

  it("when consumer succeeds on public share, does not resolve OAuth lazily", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    mockDiscogsOAuthService.makeConsumerRequest.mockResolvedValue(
      releaseDetail,
    );
    const resolveVerifiedOAuth = jest.fn(async () => TOKENS);

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        resolveVerifiedOAuth,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: false,
    });

    expect(resolveVerifiedOAuth).not.toHaveBeenCalled();
  });

  it("when consumer returns 401, resolves OAuth lazily via callback", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      unauthorizedError,
    );
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockResolvedValue(
      releaseDetail,
    );
    const resolveVerifiedOAuth = jest.fn(async () => TOKENS);

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        resolveVerifiedOAuth,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: true,
    });

    expect(resolveVerifiedOAuth).toHaveBeenCalledTimes(1);
  });

  it("when consumer fails and no OAuth resolver is provided, rethrows consumer error", async () => {
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      unauthorizedError,
    );

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).not.toHaveBeenCalled();
  });

  it("when consumer fails and lazy OAuth resolve returns undefined, rethrows consumer error", async () => {
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      unauthorizedError,
    );
    const resolveVerifiedOAuth = jest.fn(async () => undefined);

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        resolveVerifiedOAuth,
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(resolveVerifiedOAuth).toHaveBeenCalledTimes(1);
    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).not.toHaveBeenCalled();
  });

  it("when consumer returns 401 and verified OAuth is provided, falls back to OAuth without a second consumer call", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      unauthorizedError,
    );
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        verifiedOAuth: TOKENS,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: true,
    });

    expect(mockDiscogsOAuthService.makeConsumerRequest).toHaveBeenCalledTimes(
      1,
    );
    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).toHaveBeenCalledTimes(1);
  });

  it("when consumer returns 404 and verified OAuth is provided, falls back to OAuth", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 7564990,
    });
    const notFoundError = new Error(
      "That release does not exist or may have been deleted.",
    ) as Error & { status: number };
    notFoundError.status = 404;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      notFoundError,
    );
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockResolvedValue(
      releaseDetail,
    );

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        verifiedOAuth: TOKENS,
      }),
    ).resolves.toEqual({
      release: releaseDetail,
      usedAuthenticatedSession: true,
    });

    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).toHaveBeenCalledTimes(1);
    expect(mockDiscogsOAuthService.makeConsumerRequest).toHaveBeenCalledTimes(
      1,
    );
  });

  it("when consumer returns 500 and verified OAuth is provided, does not resolve OAuth", async () => {
    const upstreamError = new Error("Discogs API error: 500") as Error & {
      status: number;
    };
    upstreamError.status = 500;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      upstreamError,
    );
    const resolveVerifiedOAuth = jest.fn(async () => TOKENS);

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        resolveVerifiedOAuth,
      }),
    ).rejects.toMatchObject({ status: 500 });

    expect(resolveVerifiedOAuth).not.toHaveBeenCalled();
    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).not.toHaveBeenCalled();
  });

  it("when consumer fails and OAuth also fails on public share, does not call consumer again", async () => {
    const unauthorizedError = new Error(
      "You must authenticate to access this resource.",
    ) as Error & { status: number };
    unauthorizedError.status = 401;
    mockDiscogsOAuthService.makeConsumerRequest.mockRejectedValue(
      unauthorizedError,
    );
    mockDiscogsOAuthService.makeAuthenticatedRequest.mockRejectedValue(
      unauthorizedError,
    );

    await expect(
      fetchDiscogsReleaseRecordForPublicShare({
        releaseUrl: RELEASE_URL,
        verifiedOAuth: TOKENS,
      }),
    ).rejects.toMatchObject({ status: 401 });

    expect(mockDiscogsOAuthService.makeConsumerRequest).toHaveBeenCalledTimes(
      1,
    );
    expect(
      mockDiscogsOAuthService.makeAuthenticatedRequest,
    ).toHaveBeenCalledTimes(1);
  });
});
