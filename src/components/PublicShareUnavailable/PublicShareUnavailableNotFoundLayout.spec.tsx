import { describe, expect, it, jest } from "@jest/globals";
import type React from "react";
import { PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { publicShareUnavailableHeading } from "src/constants/publicShareUnavailable.constants";
import { render, screen } from "test-utils";

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

describe("PublicShareUnavailableNotFoundLayout", () => {
  it("renders playlist unavailable content inside the public auth shell", async () => {
    const { PublicShareUnavailableNotFoundLayout } = await import(
      "src/components/PublicShareUnavailable/PublicShareUnavailableNotFoundLayout"
    );
    render(<PublicShareUnavailableNotFoundLayout kind="playlist" />);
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
  });
});
