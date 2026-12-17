import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import {
  HOME_SAMPLE_PUBLIC_PLAYLIST_PATH,
  LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
} from "src/constants/publicPlaylist.constants";

jest.mock("src/constants/e2ePlayback.constants", () => ({
  isE2eMockYoutubeEmbedEnabled: jest.fn(() => false),
}));

jest.mock("src/lib/public-share-canonical-owner.server", () => ({
  listCanonicalOwnerPublicCrateSeedIds: jest.fn(),
  listCanonicalOwnerPublicPlaylistSeedIds: jest.fn(),
}));

describe("resolvePublicShareMarketingPaths", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.resetModules();
  });

  it("when e2e mock playback is enabled, returns demo share paths", async () => {
    const e2eConstants = jest.requireMock<
      typeof import("src/constants/e2ePlayback.constants")
    >("src/constants/e2ePlayback.constants");
    jest
      .mocked(e2eConstants.isE2eMockYoutubeEmbedEnabled)
      .mockReturnValue(true);

    const { resolvePublicShareMarketingPaths } = await import(
      "src/lib/public-share-marketing-paths.server"
    );

    await expect(resolvePublicShareMarketingPaths()).resolves.toEqual({
      publicSamplePlaylistPath: LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
      publicSampleCratePath: LOGIN_DEMO_PUBLIC_CRATE_PATH,
    });
  });

  it("when canonical owner shares exist, builds paths from their ids", async () => {
    const ownerModule = jest.requireMock<
      typeof import("src/lib/public-share-canonical-owner.server")
    >("src/lib/public-share-canonical-owner.server");
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicCrateSeedIds)
      .mockResolvedValue(["aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"]);
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicPlaylistSeedIds)
      .mockResolvedValue(["11111111-2222-3333-4444-555555555555"]);

    const { resolvePublicShareMarketingPaths } = await import(
      "src/lib/public-share-marketing-paths.server"
    );

    await expect(resolvePublicShareMarketingPaths()).resolves.toEqual({
      publicSamplePlaylistPath:
        "/playlist/11111111-2222-3333-4444-555555555555",
      publicSampleCratePath: "/crate/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    });
  });

  it("when no canonical playlist exists, falls back to the home sample path", async () => {
    const ownerModule = jest.requireMock<
      typeof import("src/lib/public-share-canonical-owner.server")
    >("src/lib/public-share-canonical-owner.server");
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicCrateSeedIds)
      .mockResolvedValue([]);
    jest
      .mocked(ownerModule.listCanonicalOwnerPublicPlaylistSeedIds)
      .mockResolvedValue([]);

    const { resolvePublicShareMarketingPaths } = await import(
      "src/lib/public-share-marketing-paths.server"
    );

    await expect(resolvePublicShareMarketingPaths()).resolves.toEqual({
      publicSamplePlaylistPath: HOME_SAMPLE_PUBLIC_PLAYLIST_PATH,
    });
  });
});
