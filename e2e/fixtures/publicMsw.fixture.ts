import type { RequestHandler } from "msw";
import { E2E_CLIENT_MOUNTED_BUILD_VERSION } from "src/tests/msw/e2eBuildVersion.constants";
import { createDefaultAuthHandlers } from "src/tests/msw/handlers/auth";
import { createDefaultBuildVersionApiHandlers } from "src/tests/msw/handlers/buildVersion";
import { createDefaultPublicCommunityStatsApiHandlers } from "src/tests/msw/handlers/publicCommunityStats";
import { createDefaultPublicContactApiHandlers } from "src/tests/msw/handlers/publicContact";
import { createDefaultPublicCrateApiHandlers } from "src/tests/msw/handlers/publicCrate";
import { createDefaultPublicPlaylistApiHandlers } from "src/tests/msw/handlers/publicPlaylist";
import { createDefaultReleaseApiHandlers } from "src/tests/msw/handlers/release";
import { createDefaultTrackApiHandlers } from "src/tests/msw/handlers/tracks";
import { test as authenticatedTest, expect } from "./msw.fixture";

export const test = authenticatedTest.extend<{ handlers: RequestHandler[] }>({
  handlers: async ({ context: _context }, use) => {
    await use([
      ...createDefaultAuthHandlers(),
      ...createDefaultBuildVersionApiHandlers({
        version: E2E_CLIENT_MOUNTED_BUILD_VERSION,
      }),
      ...createDefaultPublicCommunityStatsApiHandlers(),
      ...createDefaultPublicContactApiHandlers(),
      ...createDefaultPublicCrateApiHandlers(),
      ...createDefaultPublicPlaylistApiHandlers(),
      ...createDefaultReleaseApiHandlers(),
      ...createDefaultTrackApiHandlers(),
    ]);
  },
});

export { expect };
