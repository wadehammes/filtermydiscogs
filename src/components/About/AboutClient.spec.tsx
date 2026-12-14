import { beforeEach, describe, expect, it } from "@jest/globals";
import { AboutClientPageObject } from "src/components/About/AboutClient.po";
import { ABOUT_GITHUB_TILE_TITLE } from "src/constants/about.constants";
import { SITE_NAME, SITE_TAGLINE } from "src/constants/siteMetadata";
import { screen } from "test-utils";

let po: AboutClientPageObject;

describe("AboutClient", () => {
  beforeEach(() => {
    po = new AboutClientPageObject();
  });

  it("when mounted, shows the tagline hero, donation section, and utility tiles", () => {
    po.renderAboutClient();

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
    expect(
      screen.getByRole("link", { name: "Send a message" }),
    ).toHaveAttribute("href", "/contact");
  });
});
