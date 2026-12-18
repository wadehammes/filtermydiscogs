import { describe, expect, it } from "@jest/globals";
import { PublicShareUnavailablePage } from "src/components/PublicShareUnavailable/PublicShareUnavailablePage.component";
import {
  PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
  PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";
import {
  PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
  publicShareUnavailableHeading,
  publicShareUnavailableLoginFeature,
} from "src/constants/publicShareUnavailable.constants";
import { render, screen } from "test-utils";

describe("PublicShareUnavailablePage", () => {
  it("renders crate unavailable copy with demo link and home link", () => {
    render(<PublicShareUnavailablePage kind="crate" />);

    expect(screen.getByTestId("fmdPublicCrateUnavailable")).toBeInTheDocument();
    expect(
      screen.getByRole("main", {
        name: PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: publicShareUnavailableHeading("crate"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
      }),
    ).toHaveAttribute("href", "/");
    expect(
      screen.getByRole("link", { name: "See a public crate example" }),
    ).toHaveAttribute("href", LOGIN_DEMO_PUBLIC_CRATE_PATH);
    expect(
      screen.getByTestId("fmdPublicShareUnavailableFeatureCard-crate"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: publicShareUnavailableLoginFeature("crate").title,
      }),
    ).toBeInTheDocument();
  });

  it("renders playlist unavailable copy with demo link", () => {
    render(<PublicShareUnavailablePage kind="playlist" />);

    expect(
      screen.getByTestId("fmdPublicPlaylistUnavailable"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("main", {
        name: PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See a public playlist example" }),
    ).toHaveAttribute("href", LOGIN_DEMO_PUBLIC_PLAYLIST_PATH);
    expect(
      screen.getByTestId("fmdPublicShareUnavailableFeatureCard-playlist"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: publicShareUnavailableLoginFeature("playlist").title,
      }),
    ).toBeInTheDocument();
  });
});
