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

jest.mock("src/utils/windowLocationNavigation");

type DeployRefreshRecoveryModule =
  typeof import("src/utils/deployRefreshRecovery");

const deployRefreshRecovery =
  require("src/utils/deployRefreshRecovery") as DeployRefreshRecoveryModule;

const {
  armDeployRefreshRecoverySession,
  CHUNK_LOAD_RELOAD_ONCE_SESSION_KEY,
  DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM,
  DEPLOY_REFRESH_RECOVERY_SESSION_KEY,
  installChunkLoadRecoveryReload,
  navigateForDeploymentUpdate,
  runClientBootstrapAfterDeployNavigation,
  shouldSkipDomViewTransitionForDeployRecovery,
  skipActiveDocumentViewTransition,
  stripDeployRefreshCacheBustQueryParam,
} = deployRefreshRecovery;

const {
  reloadWindowLocation: reloadWindowLocationMock,
  replaceWindowLocation: replaceWindowLocationMock,
} = jest.requireMock("src/utils/windowLocationNavigation") as {
  reloadWindowLocation: jest.Mock;
  replaceWindowLocation: jest.Mock;
};

describe("navigateForDeploymentUpdate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setWindowLocation("http://localhost/collection");
    sessionStorage.clear();
  });

  it("replaces the location with a cache-bust param and arms recovery", () => {
    navigateForDeploymentUpdate();

    expect(
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY),
    ).toBe("1");
    expect(sessionStorage.getItem(DEPLOY_REFRESH_RECOVERY_SESSION_KEY)).toBe(
      "1",
    );
    expect(replaceWindowLocationMock).toHaveBeenCalledWith(
      expect.stringMatching(
        new RegExp(`[?&]${DEPLOY_REFRESH_CACHE_BUST_QUERY_PARAM}=\\d+`),
      ),
    );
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

describe("installChunkLoadRecoveryReload", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
  });

  it("reloads once when a chunk load error fires", () => {
    installChunkLoadRecoveryReload();

    window.dispatchEvent(
      new ErrorEvent("error", { message: "Loading chunk 9 failed" }),
    );

    expect(sessionStorage.getItem(CHUNK_LOAD_RELOAD_ONCE_SESSION_KEY)).toBe(
      "1",
    );
    expect(reloadWindowLocationMock).toHaveBeenCalledTimes(1);

    reloadWindowLocationMock.mockClear();
    window.dispatchEvent(
      new ErrorEvent("error", { message: "Loading chunk 10 failed" }),
    );
    expect(reloadWindowLocationMock).not.toHaveBeenCalled();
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
