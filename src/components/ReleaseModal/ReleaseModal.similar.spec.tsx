import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  mockCollectionLoadState,
  mockUseMediaQuery,
  ReleaseModalPageObject,
} from "src/components/ReleaseModal/ReleaseModal.po";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { screen, waitFor, within } from "test-utils";

const buildSimilarReleasesFixture = () => {
  const sourceRelease = releaseFactory.withStyles(["Techno", "Ambient"], {
    instance_id: "source-instance",
    basic_information: {
      genres: ["Electronic"],
      master_id: 100,
      title: "Source Album",
    },
  });
  const similarRelease = releaseFactory.withStyles(["Techno", "House"], {
    instance_id: "similar-instance",
    basic_information: {
      master_id: 200,
      title: "Similar Album",
    },
  });

  return { sourceRelease, similarRelease };
};

const buildPaginatedSimilarReleasesFixture = () => {
  const sourceRelease = releaseFactory.withStyles(["Techno", "Ambient"], {
    instance_id: "source-instance",
    basic_information: {
      genres: ["Electronic"],
      master_id: 100,
      title: "Source Album",
    },
  });
  const similarReleases = Array.from({ length: 60 }, (_, index) =>
    releaseFactory.withStyles(["Techno", "House"], {
      instance_id: `similar-${index}`,
      basic_information: {
        master_id: 200 + index,
        title: `Peer ${String(index).padStart(2, "0")}`,
      },
    }),
  );

  return { sourceRelease, similarReleases };
};

const expectSimilarSidebar = async () => {
  await waitFor(() => {
    expect(screen.getByTestId("fmdReleaseSimilarSidebar")).toBeInTheDocument();
  });
};

const expectSimilarReleaseTitle = async (title: string) => {
  await waitFor(() => {
    expect(screen.getByText(title)).toBeInTheDocument();
  });
};

const expectSimilarSidebarLoaded = async () => {
  await waitFor(() => {
    expect(
      screen.queryByTestId("fmdReleaseSimilarSidebarLoading"),
    ).not.toBeInTheDocument();
  });
};

let po: ReleaseModalPageObject;

describe("ReleaseModal similar sidebar", () => {
  beforeEach(() => {
    po = new ReleaseModalPageObject();
    mockUseMediaQuery.mockReturnValue(false);
  });

  it("lists similar collection releases and switches the modal on row click", async () => {
    const user = userEvent.setup();
    const { sourceRelease, similarRelease } = buildSimilarReleasesFixture();
    const onReleaseClick = jest.fn();

    po.mockAllReleases([sourceRelease, similarRelease]);
    po.renderReleaseModal({
      release: sourceRelease,
      onReleaseClick,
    });

    await expectSimilarSidebar();
    await expectSimilarReleaseTitle("Similar Album");
    await expectSimilarSidebarLoaded();

    await user.click(
      screen.getByRole("button", { name: "Open Similar Album details" }),
    );

    expect(onReleaseClick).toHaveBeenCalledWith("similar-instance");
  });

  it("renders similar releases below notes in the main scroll area on mobile", async () => {
    const { sourceRelease, similarRelease } = buildSimilarReleasesFixture();

    po.mockAllReleases([sourceRelease, similarRelease]);
    po.renderReleaseModal({ release: sourceRelease });

    await expectSimilarSidebar();

    const modalBody = screen.getByTestId("fmdReleaseModalBody");
    const notesSection = within(modalBody).getByRole("region", {
      name: "Release notes",
    });
    const similarSection = within(modalBody).getByTestId(
      "fmdReleaseSimilarSidebar",
    );

    expect(
      notesSection.compareDocumentPosition(similarSection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);
  });

  it("renders similar releases in the desktop aside column", async () => {
    const { sourceRelease, similarRelease } = buildSimilarReleasesFixture();

    mockUseMediaQuery.mockReturnValue(true);
    po.mockAllReleases([sourceRelease, similarRelease]);
    po.renderReleaseModalInPlaybackShell({ release: sourceRelease });

    await waitFor(() => {
      expect(
        screen.getByTestId("fmdReleaseSimilarSidebar"),
      ).toBeInTheDocument();
    });

    const dialog = screen.getByTestId("fmdReleaseModal");

    await expectSimilarSidebar();

    expect(
      within(screen.getByTestId("fmdReleaseModalBody")).queryByTestId(
        "fmdReleaseSimilarSidebar",
      ),
    ).not.toBeInTheDocument();

    expect(
      dialog.querySelector('[class*="splitContent"][class*="modalMain"]'),
    ).not.toBeNull();
  });

  it("advances the similar list when the next page control is clicked", async () => {
    const user = userEvent.setup();
    const { sourceRelease, similarReleases } =
      buildPaginatedSimilarReleasesFixture();

    po.mockAllReleases([sourceRelease, ...similarReleases]);
    po.renderReleaseModal({ release: sourceRelease });

    await expectSimilarSidebar();
    await expectSimilarSidebarLoaded();

    await waitFor(() => {
      expect(
        screen.getByTestId("fmdReleaseSimilarSidebarCount"),
      ).toHaveTextContent(/similar$/);
      expect(
        screen.getByTestId("fmdReleaseSimilarSidebarPage"),
      ).toHaveTextContent("1 of 2");
    });

    const getVisibleSimilarTitles = () =>
      within(screen.getByTestId("fmdReleaseSimilarSidebar"))
        .getAllByRole("button", { name: /^Open .+ details$/ })
        .map((button) => button.textContent?.trim() ?? "");

    const titlesBeforeNextPage = getVisibleSimilarTitles();

    await user.click(
      screen.getByRole("button", { name: "Next similar releases page" }),
    );

    await waitFor(() => {
      expect(getVisibleSimilarTitles().join("|")).not.toBe(
        titlesBeforeNextPage.join("|"),
      );
    });

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarPage"),
    ).toHaveTextContent("2 of 2");
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarCount"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("fmdReleaseSimilarSidebarLoading"),
    ).not.toBeInTheDocument();
  });

  it("when similar scoring waits on the next paint, shows the loading shell", () => {
    const { sourceRelease, similarRelease } = buildSimilarReleasesFixture();

    po.mockAllReleases([sourceRelease, similarRelease]);
    po.renderReleaseModal({ release: sourceRelease });

    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarLoading"),
    ).toBeInTheDocument();
  });

  it("when collection pagination is still in progress, keeps the similar loading shell until the collection finishes", async () => {
    const { sourceRelease, similarRelease } = buildSimilarReleasesFixture();

    mockCollectionLoadState.hasNextPage = true;
    po.mockAllReleases([sourceRelease, similarRelease]);
    po.renderReleaseModal({ release: sourceRelease });

    await expectSimilarSidebar();
    expect(
      screen.getByTestId("fmdReleaseSimilarSidebarLoading"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Similar Album", { exact: true }),
    ).not.toBeInTheDocument();
  });
});
