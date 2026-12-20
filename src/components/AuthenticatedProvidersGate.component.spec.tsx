import { beforeEach, describe, expect, it } from "@jest/globals";
import {
  AuthenticatedProvidersGatePageObject,
  testAuthenticatedAuthState,
} from "src/components/AuthenticatedProvidersGate.component.po";
import { setWindowLocation } from "src/tests/mocks/mockWindowLocation";
import { screen } from "test-utils";

let po: AuthenticatedProvidersGatePageObject;

const publicCratePath = "/crate/ab65c378-fab9-42c0-96bb-c308d413cbbb";
const publicPlaylistPath = "/playlist/11111111-2222-3333-4444-555555555555";

describe("AuthenticatedProvidersGate", () => {
  beforeEach(() => {
    po = new AuthenticatedProvidersGatePageObject();
  });

  it.each<[string, string]>([
    ["/", "home"],
    [publicCratePath, "public crate"],
    [publicPlaylistPath, "public playlist"],
  ])(
    "when logged out on %s, renders route content without the playback shell",
    (pathname) => {
      po.renderAuthenticatedProvidersGate({ pathname });

      expect(
        screen.queryByTestId(po.playbackShellTestId),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId(po.childProbeTestId)).toHaveTextContent(
        "child",
      );
    },
  );

  it("passes children through without the authenticated shell on logged-out protected routes", () => {
    po.renderAuthenticatedProvidersGate({ pathname: "/collection" });

    expect(
      screen.queryByTestId(po.playbackShellTestId),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId(po.childProbeTestId)).toHaveTextContent("child");
  });

  it.each<[string, string]>([
    ["/collection", "protected collection"],
    ["/about", "marketing about"],
    ["/faq", "marketing faq"],
    [publicPlaylistPath, "signed-in public playlist"],
    [publicCratePath, "signed-in public crate"],
  ])(
    "when the session is active on %s, wraps children in the playback providers shell",
    (pathname) => {
      po.renderAuthenticatedProvidersGate({
        pathname,
        authInitialState: testAuthenticatedAuthState,
      });

      expect(screen.getByTestId(po.playbackShellTestId)).toBeInTheDocument();
      expect(screen.getByTestId(po.childProbeTestId)).toHaveTextContent(
        "child",
      );
    },
  );

  it("passes children through when the live URL is a public playlist but the router pathname still points at a protected route", () => {
    setWindowLocation(`http://localhost${publicPlaylistPath}`);

    po.setPathname("/collection");
    po.renderAuthenticatedProvidersGate({ pathname: "/collection" });

    expect(
      screen.queryByTestId(po.playbackShellTestId),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId(po.childProbeTestId)).toHaveTextContent("child");
  });
});
