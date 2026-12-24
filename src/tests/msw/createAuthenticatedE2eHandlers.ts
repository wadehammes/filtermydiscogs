import type { RequestHandler } from "msw";
import type { AuthStatus } from "src/services/auth.service";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { E2E_SERVER_LATEST_BUILD_VERSION } from "src/tests/msw/e2eBuildVersion.constants";
import { buildE2eCollectionReleases } from "src/tests/msw/e2eCollectionData";
import { createDefaultAuthHandlers } from "src/tests/msw/handlers/auth";
import { createDefaultBuildVersionApiHandlers } from "src/tests/msw/handlers/buildVersion";
import { createDefaultCollectionApiHandlers } from "src/tests/msw/handlers/collection";
import { createDefaultCollectionCommandApiHandlers } from "src/tests/msw/handlers/collectionCommand";
import { createDefaultCrateApiHandlers } from "src/tests/msw/handlers/crates";
import { createDefaultDashboardApiHandlers } from "src/tests/msw/handlers/dashboard";
import { createDefaultPlaylistApiHandlers } from "src/tests/msw/handlers/playlists";
import { createDefaultPublicCommunityStatsApiHandlers } from "src/tests/msw/handlers/publicCommunityStats";
import { createDefaultPublicContactApiHandlers } from "src/tests/msw/handlers/publicContact";
import { createDefaultReleaseApiHandlers } from "src/tests/msw/handlers/release";
import { createDefaultTrackApiHandlers } from "src/tests/msw/handlers/tracks";
import { createDefaultUserApiHandlers } from "src/tests/msw/handlers/user";
import type { DiscogsRelease } from "src/types";
export function createAuthenticatedE2eHandlers(options?: {
  authStatus?: AuthStatus;
  releases?: DiscogsRelease[];
  collectionDelayMs?: number;
}): RequestHandler[] {
  const authStatus = options?.authStatus ?? authStatusFactory.authenticated();
  const releases = options?.releases ?? buildE2eCollectionReleases();
  const collectionDelayMs = options?.collectionDelayMs ?? 0;

  return [
    ...createDefaultAuthHandlers({ authStatus }),
    ...createDefaultBuildVersionApiHandlers({
      version: E2E_SERVER_LATEST_BUILD_VERSION,
    }),
    ...createDefaultPublicCommunityStatsApiHandlers(),
    ...createDefaultPublicContactApiHandlers(),
    ...createDefaultCrateApiHandlers({ releases }),
    ...createDefaultCollectionApiHandlers({
      releases,
      delayMs: collectionDelayMs,
    }),
    ...createDefaultCollectionCommandApiHandlers(),
    ...createDefaultDashboardApiHandlers({ releases }),
    ...createDefaultReleaseApiHandlers(),
    ...createDefaultUserApiHandlers(),
    ...createDefaultTrackApiHandlers(),
    ...createDefaultPlaylistApiHandlers(),
  ];
}
