import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { PublicReleaseSummaryHeroPageObject } from "src/components/PublicReleaseSummaryHero/PublicReleaseSummaryHero.po";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { setupExecCommandCopyMock } from "src/tests/mocks/setupExecCommandCopyMock.mock";
import { toast } from "src/utils/toast";
import { screen, waitFor } from "test-utils";

let po: PublicReleaseSummaryHeroPageObject;

describe("PublicReleaseSummaryHero", () => {
  beforeEach(() => {
    po = new PublicReleaseSummaryHeroPageObject();
  });

  afterEach(() => {
    po.resetSiteUrlEnv();
    jest.restoreAllMocks();
  });

  it("loads hero metadata via the public discogs release query", async () => {
    const release = releaseFactory.build({
      basic_information: {
        id: 249504,
        resource_url: "https://api.discogs.com/releases/249504",
      },
    });

    po.renderHero(release);

    await waitFor(() => {
      expect(po.mockApi.discogsRelease).toHaveBeenCalledWith("249504", {
        publicShare: true,
      });
    });
  });

  it("renders format and genre/style pills as static labels", () => {
    const release = releaseFactory.build({
      basic_information: {
        formats: [{ name: "Vinyl", qty: "1" }],
        genres: ["Electronic"],
        styles: ["House"],
      },
    });

    po.renderHero(release);

    expect(screen.getByText("Vinyl")).toBeInTheDocument();
    expect(screen.getByText("Electronic")).toBeInTheDocument();
    expect(screen.getByText("House")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /filter by vinyl format/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /filter by house style/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /add to crate/i }),
    ).not.toBeInTheDocument();
  });

  it("renders View on Discogs in the toolbar when resource_url is present", () => {
    const release = releaseFactory.build({
      basic_information: {
        resource_url: "https://api.discogs.com/releases/249504",
      },
    });

    po.renderHero(release);

    expect(
      screen.getByRole("link", { name: "View on Discogs" }),
    ).toHaveAttribute("href", "https://www.discogs.com/release/249504");
  });

  it("when copy listen link is activated, copies the public listen link", async () => {
    const { execCommandMock, restore } = setupExecCommandCopyMock(
      "https://filtermydisco.gs/release/249504",
    );

    try {
      const user = userEvent.setup();
      const release = releaseFactory.build({
        basic_information: {
          id: 249504,
          resource_url: "https://api.discogs.com/releases/249504",
        },
      });

      po.renderHero(release);

      await user.click(
        screen.getByRole("button", { name: "Copy listen link" }),
      );

      await waitFor(() => {
        expect(execCommandMock).toHaveBeenCalledWith("copy");
      });
      expect(toast.success).toHaveBeenCalledWith("Link copied to clipboard");
    } finally {
      restore();
    }
  });
});
