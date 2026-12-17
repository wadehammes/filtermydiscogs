import { describe, expect, it, jest } from "@jest/globals";
import type React from "react";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";
import { render, screen } from "test-utils";

jest.mock("src/components/Login/HomeJsonLd.component", () => ({
  HomeJsonLd: () => null,
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("src/components/Login/Login.component", () => ({
  Login: ({
    publicSamplePlaylistPath,
    publicSampleCratePath,
  }: {
    publicSamplePlaylistPath: string;
    publicSampleCratePath?: string;
  }) => (
    <div
      data-testid="fmdLogin"
      data-playlist-path={publicSamplePlaylistPath}
      data-crate-path={publicSampleCratePath ?? ""}
    />
  ),
}));

jest.mock("src/lib/public-share-marketing-paths.server", () => ({
  resolvePublicShareMarketingPaths: jest.fn(),
}));

describe("Home page", () => {
  it("passes resolved public share sample paths into Login", async () => {
    const marketingPaths = jest.requireMock<
      typeof import("src/lib/public-share-marketing-paths.server")
    >("src/lib/public-share-marketing-paths.server");
    jest
      .mocked(marketingPaths.resolvePublicShareMarketingPaths)
      .mockResolvedValue({
        publicSamplePlaylistPath: LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
        publicSampleCratePath: LOGIN_DEMO_PUBLIC_CRATE_PATH,
      });

    const { default: Home } = await import("src/app/page");

    render(await Home());

    const login = screen.getByTestId("fmdLogin");

    expect(login).toHaveAttribute(
      "data-playlist-path",
      LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
    );
    expect(login).toHaveAttribute(
      "data-crate-path",
      LOGIN_DEMO_PUBLIC_CRATE_PATH,
    );
  });
});
