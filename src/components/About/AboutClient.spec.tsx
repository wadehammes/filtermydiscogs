import { describe, expect, it, jest } from "@jest/globals";
import { AboutClient } from "src/components/About/AboutClient.component";
import { ABOUT_GITHUB_TILE_TITLE } from "src/constants/about.constants";
import { SITE_NAME, SITE_TAGLINE } from "src/constants/siteMetadata";
import { render, screen } from "test-utils";

jest.mock("src/hooks/useHashScrollOnMount.hook", () => ({
  useHashScrollOnMount: jest.fn(),
}));

describe("AboutClient", () => {
  it("renders the marketing about shell with hero, donation, and utility tiles", () => {
    render(<AboutClient />);

    expect(screen.getByTestId("fmdAbout")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      SITE_TAGLINE,
    );
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: `Help keep ${SITE_NAME} free`,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: ABOUT_GITHUB_TILE_TITLE }),
    ).toBeInTheDocument();
  });
});
