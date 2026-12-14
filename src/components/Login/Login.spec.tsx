import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { LoginPageObject } from "src/components/Login/Login.po";
import { LOGIN_FEATURES } from "src/components/Login/loginFeatures.constants";
import { SIGN_IN_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { LOGIN_PAGE_UI_COPY } from "src/constants/loginPageCopy.registry";
import { LOGIN_PREVIEW_VIDEO_URL } from "src/constants/loginPreviewMedia";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import { HOME_SAMPLE_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";
import { SITE_LEAD, SITE_TAGLINE } from "src/constants/siteMetadata";
import { testUnauthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { screen, waitFor, within } from "test-utils";

jest.mock("youtube-video-element/react", () => {
  const React = require("react");

  return {
    __esModule: true,
    default: React.forwardRef(
      ({ src }: { src: string }, ref: React.Ref<HTMLDivElement>) => (
        <div ref={ref} data-testid="mockYoutubeVideo" data-src={src} />
      ),
    ),
  };
});

let po: LoginPageObject;

describe("Login", () => {
  beforeEach(() => {
    po = new LoginPageObject();
  });

  it("labels the sign-in landing region for screen readers", () => {
    po.renderLogin();

    expect(
      screen.getByRole("region", { name: SIGN_IN_REGION_LABEL }),
    ).toBeInTheDocument();
  });

  it("keeps the landing visible while the session is checked", () => {
    po.renderLogin({
      ...testUnauthenticatedAuthState,
      isCheckingAuth: true,
    });

    expect(screen.getByTestId(po.testId)).toHaveAttribute("aria-busy", "true");
    const header = screen.getByTestId("fmdPublicPageHeader");
    expect(
      within(header).getByRole("button", { name: "Connect with Discogs" }),
    ).toBeInTheDocument();
    const landing = screen.getByTestId(po.testId);
    expect(
      within(landing).getAllByRole("button", { name: "Connect with Discogs" }),
    ).toHaveLength(2);
  });

  it("renders the connect call to action", () => {
    po.renderLogin();
    const header = screen.getByTestId("fmdPublicPageHeader");
    expect(
      within(header).getByRole("button", { name: "Connect with Discogs" }),
    ).toBeInTheDocument();
    const landing = screen.getByTestId(po.testId);
    expect(
      within(landing).getAllByRole("button", { name: "Connect with Discogs" }),
    ).toHaveLength(2);
  });

  it("when Connect with Discogs is pressed on the landing, starts OAuth", async () => {
    const user = userEvent.setup();
    let locationHref = "http://localhost/";

    const originalDescriptor = Object.getOwnPropertyDescriptor(
      window.location,
      "href",
    );

    try {
      Object.defineProperty(window.location, "href", {
        configurable: true,
        get: () => locationHref,
        set: (value: string) => {
          locationHref = value;
        },
      });
    } catch {
      return;
    }

    po.renderLogin();

    const landingRegion = screen.getByRole("region", {
      name: SIGN_IN_REGION_LABEL,
    });
    await user.click(
      within(landingRegion).getAllByRole("button", {
        name: "Connect with Discogs",
      })[0]!,
    );

    expect(locationHref).toBe("/api/auth/discogs");

    if (originalDescriptor) {
      Object.defineProperty(window.location, "href", originalDescriptor);
    }
  });

  it("renders the bottom connect section above the footer", () => {
    po.renderLogin();
    expect(
      screen.getByRole("heading", {
        name: LOGIN_PAGE_UI_COPY.bottomCtaHeading,
      }),
    ).toBeInTheDocument();
  });

  it("renders the preview demo and hero content", async () => {
    po.renderLogin();

    expect(screen.getByTestId("fmdLoginPreviewDemo")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: new RegExp(SITE_TAGLINE),
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(SITE_LEAD)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId("mockYoutubeVideo")).toHaveAttribute(
        "data-src",
        LOGIN_PREVIEW_VIDEO_URL,
      );
    });
    expect(
      screen.getByRole("link", {
        name: LOGIN_PAGE_UI_COPY.publicShareTeaserPlaylistLinkLabel,
      }),
    ).toHaveAttribute("href", HOME_SAMPLE_PUBLIC_PLAYLIST_PATH);
    expect(
      screen.getByRole("link", {
        name: LOGIN_PAGE_UI_COPY.publicShareTeaserCrateLinkLabel,
      }),
    ).toHaveAttribute("href", LOGIN_DEMO_PUBLIC_CRATE_PATH);
  });

  it("renders feature rows and footer links", () => {
    po.renderLogin();

    for (const feature of LOGIN_FEATURES) {
      expect(screen.getByText(feature.eyebrow)).toBeInTheDocument();
      expect(screen.getByText(feature.title)).toBeInTheDocument();
      if (feature.imageAlt) {
        expect(
          screen.getByRole("img", { name: feature.imageAlt }),
        ).toBeInTheDocument();
      }
    }
    expect(
      screen.getAllByRole("link", { name: "About" }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("link", { name: "Contribute to the project" }),
    ).toHaveAttribute("href", "/about#support");
    expect(screen.getByTestId("fmdPageFooterFun")).toBeInTheDocument();
    expect(
      screen.getByText("Live totals from collectors using FilterMyDisco.gs."),
    ).toBeInTheDocument();
    expect(screen.getByText("128")).toBeInTheDocument();
    expect(screen.getByText("Crates created")).toBeInTheDocument();
  });
});
