import { describe, expect, it, jest } from "@jest/globals";
import type React from "react";
import { PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  publicShareUnavailableHeading,
  publicShareUnavailableLoginFeature,
} from "src/constants/publicShareUnavailable.constants";
import { PRIVATE_PAGE_ROBOTS } from "src/constants/siteMetadata";
import { render, screen } from "test-utils";

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

describe("PublicPlaylistNotFound", () => {
  it("exports unavailable segment metadata", async () => {
    const { metadata } = await import("./not-found");
    expect(metadata.robots).toEqual(PRIVATE_PAGE_ROBOTS);
    expect(metadata.title).toMatch(/playlist unavailable/i);
  });

  it("renders the playlist unavailable not-found layout", async () => {
    const { default: PublicPlaylistNotFound } = await import("./not-found");
    render(<PublicPlaylistNotFound />);

    expect(
      screen.getByRole("main", {
        name: PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: publicShareUnavailableHeading("playlist"),
      }),
    ).toBeInTheDocument();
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
