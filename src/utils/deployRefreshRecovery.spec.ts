import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY } from "src/constants/whatsNew.constants";
import { setWindowLocation } from "src/tests/mocks/mockWindowLocation";
import {
  armDeployRefreshRecoverySession,
  DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM,
  DEPLOY_REFRESH_RECOVERY_SESSION_KEY,
  navigateForDeploymentUpdate,
  runClientBootstrapAfterDeployNavigation,
  shouldSkipDomViewTransitionForDeployRecovery,
  skipActiveDocumentViewTransition,
  stripDeployRefreshCacheBustQueryParam,
} from "src/utils/deployRefreshRecovery";

describe("navigateForDeploymentUpdate", () => {
  beforeEach(() => {
    setWindowLocation("http://localhost/collection");
    sessionStorage.clear();
  });

  it("replaces the location with a cache-bust param and arms recovery", () => {
    const replaceSpy = jest
      .spyOn(window.location, "replace")
      .mockImplementation(() => {});

    navigateForDeploymentUpdate();

    expect(
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY),
    ).toBe("1");
    expect(sessionStorage.getItem(DEPLOY_REFRESH_RECOVERY_SESSION_KEY)).toBe(
      "1",
    );
    expect(replaceSpy).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(`[?&]${DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM}=\\d+`),
      ),
    );

    replaceSpy.mockRestore();
  });
});

describe("runClientBootstrapAfterDeployNavigation", () => {
  beforeEach(() => {
    setWindowLocation(
      `http://localhost/collection?${DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM}=1`,
    );
    sessionStorage.clear();
  });

  afterEach(() => {
    document.documentElement.classList.remove("theme-transitioning");
  });

  it("strips the cache-bust param and arms one-shot DOM view-transition skip", () => {
    armDeployRefreshRecoverySession();
    document.documentElement.classList.add("theme-transitioning");

    runClientBootstrapAfterDeployNavigation();

    expect(window.location.search).toBe("");
    expect(
      document.documentElement.classList.contains("theme-transitioning"),
    ).toBe(false);
    expect(shouldSkipDomViewTransitionForDeployRecovery()).toBe(true);
    expect(
      sessionStorage.getItem(DEPLOY_REFRESH_RECOVERY_SESSION_KEY),
    ).toBeNull();
  });
});

describe("stripDeployRefreshCacheBustQueryParam", () => {
  it("removes only the deploy refresh cache-bust query param", () => {
    setWindowLocation(
      `http://localhost/collection?sort=artist&${DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM}=99`,
    );

    stripDeployRefreshCacheBustQueryParam();

    expect(window.location.search).toBe("?sort=artist");
  });
});

describe("skipActiveDocumentViewTransition", () => {
  it("calls skipTransition on an active document view transition", () => {
    const skipTransition = jest.fn();

    Object.defineProperty(document, "activeViewTransition", {
      configurable: true,
      value: { skipTransition, finished: Promise.resolve() },
    });

    skipActiveDocumentViewTransition();

    expect(skipTransition).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, "activeViewTransition", {
      configurable: true,
      value: undefined,
    });
  });
});
