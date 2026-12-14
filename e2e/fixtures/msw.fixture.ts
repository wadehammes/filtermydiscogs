import { defineNetworkFixture, type NetworkFixture } from "@msw/playwright";
import type { RequestHandler, UnhandledFrameHandle } from "msw";
import { HttpNetworkFrame } from "msw/experimental";
import { createAuthenticatedE2eHandlers } from "src/tests/msw/createAuthenticatedE2eHandlers";
import { installClearClientStorage } from "../helpers/clearClientStorage";
import { installHideNextDevOverlay } from "../helpers/hideNextDevOverlay";
import { test as base, expect } from "./browser.fixture";

type AuthenticatedE2eHandlerOptions = NonNullable<
  Parameters<typeof createAuthenticatedE2eHandlers>[0]
>;

type MswFixtures = {
  authenticatedE2eHandlerOptions: AuthenticatedE2eHandlerOptions | undefined;
  handlers: RequestHandler[];
  network: NetworkFixture;
};

const isFilterMyDiscogsApiRequest = (requestUrl: string): boolean => {
  let parsed: URL;

  try {
    parsed = new URL(requestUrl);
  } catch {
    return false;
  }

  if (!parsed.pathname.startsWith("/api/")) {
    return false;
  }

  return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
};

const onUnhandledApiFrame: UnhandledFrameHandle = ({ frame, defaults }) => {
  if (!(frame instanceof HttpNetworkFrame)) {
    return;
  }

  if (!isFilterMyDiscogsApiRequest(frame.data.request.url)) {
    frame.passthrough();
    return;
  }

  defaults.error();
};

export const test = base.extend<MswFixtures>({
  context: async ({ context }, use) => {
    await installHideNextDevOverlay(context);
    await installClearClientStorage(context);
    await use(context);
  },
  authenticatedE2eHandlerOptions: undefined,
  handlers: async ({ authenticatedE2eHandlerOptions }, use) => {
    await use(createAuthenticatedE2eHandlers(authenticatedE2eHandlerOptions));
  },
  network: [
    async ({ context, handlers }, use) => {
      const network = defineNetworkFixture({
        context,
        handlers,
        onUnhandledFrame: onUnhandledApiFrame,
      });

      await network.enable();
      await use(network);
      await network.disable();
    },
    { auto: true },
  ],
});

export { expect };
