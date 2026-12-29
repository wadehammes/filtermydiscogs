import type { RequestHandler } from "msw";
import { createAuthenticatedE2eHandlers } from "src/tests/msw/createAuthenticatedE2eHandlers";
import { createDefaultPublicCrateApiHandlers } from "src/tests/msw/handlers/publicCrate";
import { createDefaultPublicPlaylistApiHandlers } from "src/tests/msw/handlers/publicPlaylist";
import { test as authenticatedMswTest, expect } from "./msw.fixture";

export const test = authenticatedMswTest.extend<{ handlers: RequestHandler[] }>(
  {
    handlers: async ({ authenticatedE2eHandlerOptions }, use) => {
      await use([
        ...createAuthenticatedE2eHandlers(authenticatedE2eHandlerOptions),
        ...createDefaultPublicCrateApiHandlers(),
        ...createDefaultPublicPlaylistApiHandlers(),
      ]);
    },
  },
);

export { expect };
