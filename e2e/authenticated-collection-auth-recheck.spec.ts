import { HttpResponse, http } from "msw";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { expect, test } from "./fixtures/msw.fixture";
import {
  expectE2eCollectionLoaded,
  expectNotOnLogin,
} from "./helpers/authenticatedExpectations";

test.describe("authenticated collection 401 auth recheck (MSW)", () => {
  test("keeps the collection workspace when the first 401 recheck is unauthenticated but the username cookie remains", async ({
    baseURL,
    network,
    page,
  }) => {
    const authenticated = authStatusFactory.authenticated();
    const username = authenticated.username ?? "testuser";

    await page.context().addCookies([
      {
        name: "discogs_username",
        url: baseURL ?? "http://localhost:6767",
        value: username,
      },
    ]);

    let collectionUnauthorizedPending = true;
    let unauthenticatedRecheckPending = false;

    await network.use(
      http.get("/api/collection", () => {
        if (!collectionUnauthorizedPending) {
          return;
        }

        collectionUnauthorizedPending = false;
        unauthenticatedRecheckPending = true;
        return HttpResponse.json(
          { error: "Not authenticated" },
          { status: 401 },
        );
      }),
      http.get("/api/auth/check", () => {
        if (!unauthenticatedRecheckPending) {
          return;
        }

        unauthenticatedRecheckPending = false;
        return HttpResponse.json(authStatusFactory.unauthenticated());
      }),
    );

    await page.goto("/collection", { waitUntil: "load" });
    await expect(page).toHaveURL(/\/collection/, { timeout: 60_000 });
    await expectNotOnLogin(page);
    await expectE2eCollectionLoaded(page);
  });
});
