import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY,
  WHATS_NEW_OPEN_QUERY_PARAM,
  WHATS_NEW_OPEN_QUERY_VALUE,
} from "src/constants/whatsNew.constants";
import { setWindowLocation } from "src/tests/mocks/mockWindowLocation";

jest.mock("src/utils/windowLocationNavigation");

type WhatsNewOpenFromQueryModule =
  typeof import("src/utils/whatsNewOpenFromQuery");

const {
  buildUrlWithWhatsNewOpenQuery,
  handleWhatsNewOpenFromQuery,
  markWhatsNewOpenAfterReload,
  navigateToSamePageWithWhatsNewQuery,
} = require("src/utils/whatsNewOpenFromQuery") as WhatsNewOpenFromQueryModule;

const { replaceWindowLocation: replaceWindowLocationMock } = jest.requireMock(
  "src/utils/windowLocationNavigation",
) as {
  replaceWindowLocation: jest.Mock;
};

describe("buildUrlWithWhatsNewOpenQuery", () => {
  it("appends the whatsnew query flag to an existing URL", () => {
    expect(
      buildUrlWithWhatsNewOpenQuery(
        "http://localhost/collection?sort=artist#filters",
      ),
    ).toBe(
      `http://localhost/collection?sort=artist&${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}#filters`,
    );
  });
});

describe("navigateToSamePageWithWhatsNewQuery", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.removeItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY);
  });

  it("marks whats-new intent and navigates with a deploy refresh cache bust", () => {
    setWindowLocation("http://localhost/collection");
    navigateToSamePageWithWhatsNewQuery();

    expect(
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY),
    ).toBe("1");
    expect(replaceWindowLocationMock).toHaveBeenCalledWith(
      expect.stringMatching(/fmd_dr=\d+/),
    );
  });
});

describe("handleWhatsNewOpenFromQuery", () => {
  let onOpen: jest.Mock;

  beforeEach(() => {
    onOpen = jest.fn();
    setWindowLocation("http://localhost/collection");
    sessionStorage.removeItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY);
  });

  afterEach(() => {
    onOpen.mockClear();
  });

  it("when authenticated but user id is not ready, does not open or strip the param", () => {
    setWindowLocation(
      `http://localhost/collection?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: null,
      authResolved: true,
      isAuthenticated: true,
      hasUnseenWhatsNew: true,
      onOpen,
    });

    expect(onOpen).not.toHaveBeenCalled();
    expect(handledRef.current).toBe(false);
    expect(window.location.search).toBe(
      `?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
  });

  it("when auth is not resolved yet, does not open or strip the param", () => {
    setWindowLocation(
      `http://localhost/collection?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: null,
      authResolved: false,
      isAuthenticated: false,
      hasUnseenWhatsNew: true,
      onOpen,
    });

    expect(onOpen).not.toHaveBeenCalled();
    expect(handledRef.current).toBe(false);
    expect(window.location.search).toBe(
      `?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
  });

  it("when the user has unseen releases, opens the modal and strips the param", () => {
    setWindowLocation(
      `http://localhost/collection?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: "user-1",
      authResolved: true,
      isAuthenticated: true,
      hasUnseenWhatsNew: true,
      onOpen,
    });

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(handledRef.current).toBe(true);
    expect(window.location.search).toBe("");
  });

  it("when the user already saw the latest release, strips the param without opening", () => {
    setWindowLocation(
      `http://localhost/collection?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: "user-1",
      authResolved: true,
      isAuthenticated: true,
      hasUnseenWhatsNew: false,
      onOpen,
    });

    expect(onOpen).not.toHaveBeenCalled();
    expect(handledRef.current).toBe(true);
    expect(window.location.search).toBe("");
  });

  it("when signed out after auth resolves, strips the param without opening", () => {
    setWindowLocation(
      `http://localhost/?${WHATS_NEW_OPEN_QUERY_PARAM}=${WHATS_NEW_OPEN_QUERY_VALUE}`,
    );
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: null,
      authResolved: true,
      isAuthenticated: false,
      hasUnseenWhatsNew: true,
      onOpen,
    });

    expect(onOpen).not.toHaveBeenCalled();
    expect(handledRef.current).toBe(true);
    expect(window.location.search).toBe("");
  });

  it("when auth is not resolved yet, does not clear a reload intent", () => {
    setWindowLocation("http://localhost/collection");
    markWhatsNewOpenAfterReload();
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: null,
      authResolved: false,
      isAuthenticated: false,
      hasUnseenWhatsNew: true,
      onOpen,
    });

    expect(onOpen).not.toHaveBeenCalled();
    expect(handledRef.current).toBe(false);
    expect(
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY),
    ).toBe("1");
  });

  it("when the user has unseen releases after a deployment reload, opens the modal and clears the intent", () => {
    setWindowLocation("http://localhost/collection");
    markWhatsNewOpenAfterReload();
    const handledRef = { current: false };

    handleWhatsNewOpenFromQuery(handledRef, {
      userId: "user-1",
      authResolved: true,
      isAuthenticated: true,
      hasUnseenWhatsNew: true,
      onOpen,
    });

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(handledRef.current).toBe(true);
    expect(
      sessionStorage.getItem(WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY),
    ).toBe(null);
  });
});
