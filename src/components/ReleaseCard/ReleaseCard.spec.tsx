import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { ReleaseCardPageObject } from "src/components/ReleaseCard/ReleaseCard.po";
import coverStyles from "src/components/ReleaseCard/ReleaseCardCoverMedia.module.css";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  expectReleaseCrateMenuInlineWithTrigger,
  openReleaseCrateMenu,
} from "src/tests/filterControlTestHelpers";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import {
  expectReleaseOpenPrefetchAfterHover,
  setupReleaseOpenPrefetchHoverTimers,
  teardownReleaseOpenPrefetchHoverTimers,
} from "src/tests/utils/expectReleaseOpenPrefetchOnHover";
import { screen, waitFor } from "test-utils";

let po: ReleaseCardPageObject;

describe("ReleaseCard", () => {
  beforeEach(() => {
    setupMockMatchMedia({ desktop: true });
    po = new ReleaseCardPageObject();
    jest.clearAllMocks();
  });

  it("renders component root", () => {
    po.renderReleaseCard();
    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
  });

  it("renders release information", () => {
    po.renderReleaseCard();

    expect(
      screen.getByRole("link", { name: /Test Artist/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Test Label/ }),
    ).toBeInTheDocument();
    const titleElement = screen.getByRole("heading", { level: 3 });
    expect(titleElement.textContent).toBe("Test Album");
    expect(screen.getByText("2020")).toBeInTheDocument();
  });

  it("displays date added in a chip above the title", () => {
    po.renderReleaseCard({
      release: releaseFactory.withDateAdded("2023-06-15T12:00:00.000Z"),
    });

    const time = screen.getByRole("time");
    expect(time).toHaveAttribute("datetime", "2023-06-15T12:00:00.000Z");
    expect(time).toHaveTextContent("Jun 15, 2023");
  });

  it("displays catalog number on the label and year meta line", () => {
    po.renderReleaseCard({
      release: releaseFactory.withDisplayDefaults({
        basic_information: {
          labels: [{ id: 1, name: "Test Label", catno: "ABC-123" }],
        },
      }),
    });

    expect(screen.getByText("ABC-123")).toBeInTheDocument();
    expect(screen.getByRole("time")).toBeInTheDocument();
  });

  it("displays style pills", () => {
    po.renderReleaseCard({
      release: releaseFactory.withStyles(["Rock", "Pop"]),
    });

    expect(
      screen.getByRole("button", { name: "Filter by Rock" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Filter by Pop" }),
    ).toBeInTheDocument();
  });

  it("displays format pills", () => {
    po.renderReleaseCard({
      release: releaseFactory.withNamedFormats(["Vinyl", "LP"]),
    });

    expect(
      screen.getByRole("button", { name: "Filter by Vinyl format" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Filter by LP format" }),
    ).toBeInTheDocument();
  });

  it("renders pills in a horizontal scroll row", () => {
    po.renderReleaseCard({
      release: releaseFactory.withStyles(["Rock", "Pop"]),
    });

    expect(screen.getByTestId("fmdReleaseCardPillsRow")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Filter by Rock" }),
    ).toBeInTheDocument();
  });

  it("prefetches release detail when the card is hovered", async () => {
    const release = releaseFactory.withEmptyNotes();
    const onReleaseClick = jest.fn();
    const user = setupReleaseOpenPrefetchHoverTimers();

    po.renderReleaseCard({ release, onReleaseClick });

    try {
      await expectReleaseOpenPrefetchAfterHover({
        hoverTarget: screen.getByTestId(po.testId),
        mockDiscogsRelease: po.mockApi,
        user,
      });
    } finally {
      teardownReleaseOpenPrefetchHoverTimers();
    }
  });

  it("prefetches crate membership when the trigger is hovered", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();

    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.hover(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    await waitFor(() => {
      expect(po.mockApiHelpers.releaseCrateMembership).toHaveBeenCalledWith(
        String(release.instance_id),
      );
    });
  });

  it("calls addReleaseToCrate when a crate is checked in the menu", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();

    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(po.mockApiHelpers.crates).toHaveBeenCalled();
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.click(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    const crateName = po.defaultCrateWithCount.name;

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("menuitemcheckbox", {
        name: new RegExp(crateName, "i"),
      }),
    );

    await waitFor(() => {
      expect(po.mockApiHelpers.addReleaseToCrate).toHaveBeenCalled();
    });
  });

  it("creates a crate from the menu dialog and adds the release", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();

    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.click(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("menuitem", { name: "Add to new crate" }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("fmdCreateCrateDialog")).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText("Crate name"), "Weekend favorites");
    await user.click(screen.getByRole("button", { name: "Create crate" }));

    await waitFor(() => {
      expect(po.mockApiHelpers.createCrate).toHaveBeenCalledWith(
        "Weekend favorites",
      );
      expect(po.mockApiHelpers.addReleaseToCrate).toHaveBeenCalled();
    });
  });

  it("when create crate fails, keeps the dialog open and does not add the release", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();
    const duplicateNameError = new Error(
      "A crate with this name already exists",
    );

    po.mockApiHelpers.createCrate.mockRejectedValueOnce(duplicateNameError);

    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.click(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("menuitem", { name: "Add to new crate" }),
    );

    await waitFor(() => {
      expect(screen.getByTestId("fmdCreateCrateDialog")).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText("Crate name"), "Weekend favorites");
    await user.click(screen.getByRole("button", { name: "Create crate" }));

    await waitFor(() => {
      expect(po.mockApiHelpers.createCrate).toHaveBeenCalledWith(
        "Weekend favorites",
      );
    });

    expect(screen.getByTestId("fmdCreateCrateDialog")).toBeInTheDocument();
    expect(po.mockApiHelpers.addReleaseToCrate).not.toHaveBeenCalled();
  });

  it("calls setReleaseCrateMembership when Add to all is clicked", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();
    const secondCrate = crateWithCountFactory.build({
      id: "crate-2",
      name: "Second Crate",
      is_default: false,
    });

    po.mockMultipleCrates([po.defaultCrateWithCount, secondCrate]);
    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.click(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    await waitFor(() => {
      expect(
        screen.getByTestId("fmdReleaseCrateMenuToggleAll"),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("menuitem", { name: "Add to all" }));

    await waitFor(() => {
      expect(po.mockApiHelpers.setReleaseCrateMembership).toHaveBeenCalledWith(
        String(release.instance_id),
        expect.objectContaining({
          crateIds: [po.defaultCrateWithCount.id, secondCrate.id],
          release,
        }),
      );
    });
  });

  it("calls setReleaseCrateMembership with empty crate ids when Remove from all is clicked", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();
    const secondCrate = crateWithCountFactory.build({
      id: "crate-2",
      name: "Second Crate",
      is_default: false,
    });

    po.mockMultipleCrates([po.defaultCrateWithCount, secondCrate]);
    po.mockReleaseCrateMembership([
      po.defaultCrateWithCount.id,
      secondCrate.id,
    ]);
    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.click(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    await waitFor(() => {
      expect(
        screen.getByRole("menuitem", { name: "Remove from all" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("menuitem", { name: "Remove from all" }));

    await waitFor(() => {
      expect(po.mockApiHelpers.setReleaseCrateMembership).toHaveBeenCalledWith(
        String(release.instance_id),
        expect.objectContaining({
          crateIds: [],
          release,
        }),
      );
    });
  });

  it("calls removeReleaseFromCrate when a crate is unchecked in the menu", async () => {
    const release = releaseFactory.withEmptyNotes();
    const user = userEvent.setup();

    po.mockCrateContainsRelease(release);
    po.renderReleaseCard({ release });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenuTrigger")).toBeEnabled();
    });

    await user.click(screen.getByTestId("fmdReleaseCrateMenuTrigger"));

    const crateName = po.defaultCrateWithCount.name;

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseCrateMenu")).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("menuitemcheckbox", {
        name: new RegExp(crateName, "i"),
      }),
    );

    await waitFor(() => {
      expect(po.mockApiHelpers.removeReleaseFromCrate).toHaveBeenCalled();
    });
  });

  it("applies highlighted class when isHighlighted is true", () => {
    const release = releaseFactory.withEmptyNotes();
    const { container } = po.renderReleaseCard({
      release,
      isHighlighted: true,
    });

    const card = container.querySelector(".releaseCard");
    expect(card?.className).toContain("highlighted");
  });

  it("applies inCrate class when release is in crate", async () => {
    const release = releaseFactory.withEmptyNotes();
    po.mockCrateContainsRelease(release);
    const { container } = po.renderReleaseCard({ release });

    await waitFor(() => {
      const card = container.querySelector(".releaseCard");
      expect(card?.className).toContain("inCrate");
    });
  });

  it("selects style pill when clicked", async () => {
    const user = userEvent.setup();

    po.renderReleaseCard({
      release: releaseFactory.withStyles(["Rock"]),
    });

    const stylePill = screen.getByRole("button", {
      name: "Filter by Rock",
    });
    await user.click(stylePill);

    expect(stylePill).toHaveClass("pillSelected");
  });

  it("selects format pill when clicked", async () => {
    const user = userEvent.setup();

    po.renderReleaseCard({
      release: releaseFactory.withNamedFormats(["Vinyl"]),
    });

    const formatPill = screen.getByRole("button", {
      name: "Filter by Vinyl format",
    });
    await user.click(formatPill);

    expect(formatPill).toHaveClass("pillSelected");
  });

  it("applies randomMode class when isRandomMode is true", () => {
    const { container } = po.renderReleaseCard({
      release: releaseFactory.withStyles(["Rock"]),
      isRandomMode: true,
    });

    const card = container.querySelector(".releaseCard");
    expect(card?.className).toContain("randomMode");
  });

  it("renders title link with correct URL", () => {
    po.renderReleaseCard({
      release: releaseFactory.withTitle("Test Release", 456),
    });

    const titleLink = screen.getByRole("link", {
      name: "Test Release",
    });
    expect(titleLink).toHaveAttribute(
      "href",
      "https://www.discogs.com/release/456",
    );
    expect(titleLink).toHaveAttribute("target", "_blank");
    expect(titleLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("paints an above-the-fold cover without waiting for the image load event", () => {
    const release = releaseFactory.withCoverImage(
      "https://example.com/cover.jpg",
      "https://example.com/thumb.jpg",
    );

    po.renderReleaseCard({ release, priority: true });

    const image = screen.getByAltText(release.basic_information.title);
    expect(image).toHaveClass(coverStyles.immediate);
    expect(image).not.toHaveClass(coverStyles.pending);
    expect(image).toHaveAttribute("loading", "eager");
  });

  it("hides a below-the-fold cover until the image loads", () => {
    const release = releaseFactory.withCoverImage(
      "https://example.com/cover.jpg",
      "https://example.com/thumb.jpg",
    );

    po.renderReleaseCard({ release, priority: false });

    const image = screen.getByAltText(release.basic_information.title);
    expect(image).toHaveClass(coverStyles.pending);
    expect(image).not.toHaveClass(coverStyles.immediate);
    expect(image).toHaveAttribute("loading", "lazy");
  });

  it("uses cover_image when available", () => {
    const release = releaseFactory.withCoverImage(
      "https://example.com/cover.jpg",
      "https://example.com/thumb.jpg",
    );

    po.renderReleaseCard({ release });

    const image = screen.getByAltText(release.basic_information.title);
    expect(image).toHaveAttribute("src", expect.stringContaining("cover.jpg"));
  });

  it("falls back to thumb when cover_image is not available", () => {
    const release = releaseFactory.withThumbOnly(
      "https://example.com/thumb.jpg",
    );

    po.renderReleaseCard({ release });

    const image = screen.getByAltText(release.basic_information.title);
    expect(image).toHaveAttribute("src", expect.stringContaining("thumb.jpg"));
  });

  it("when release has no cover art, shows a skeleton placeholder instead of the SVG placeholder", () => {
    const release = releaseFactory.build({
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "",
        cover_image: "",
      },
    });

    const { container } = po.renderReleaseCard({ release });

    expect(
      screen.queryByAltText(release.basic_information.title),
    ).not.toBeInTheDocument();
    expect(
      container.querySelector(".imageContainer span[aria-hidden]"),
    ).toBeInTheDocument();
  });

  it("calls onReleaseClick when cover is clicked and handler is provided", async () => {
    const release = releaseFactory.withEmptyNotes();
    const onReleaseClick = jest.fn();
    const user = userEvent.setup();

    po.renderReleaseCard({ release, onReleaseClick });

    await user.click(
      screen.getByRole("button", {
        name: `Open release details for ${release.basic_information.title}`,
      }),
    );

    expect(onReleaseClick).toHaveBeenCalledWith(String(release.instance_id));
  });

  it("opens release details from the overlay details button", async () => {
    const release = releaseFactory.withEmptyNotes();
    const onReleaseClick = jest.fn();
    const user = userEvent.setup();

    po.renderReleaseCard({ release, onReleaseClick });

    await user.click(
      screen.getByRole("button", { name: "Open release details" }),
    );

    expect(onReleaseClick).toHaveBeenCalledWith(String(release.instance_id));
  });

  it("renders a View on Discogs overlay button when onReleaseClick is provided", () => {
    const release = releaseFactory.withTitle("Test Release", 456);

    po.renderReleaseCard({
      release,
      onReleaseClick: jest.fn(),
    });

    expect(
      screen.getByRole("link", { name: "View on Discogs" }),
    ).toHaveAttribute("href", "https://www.discogs.com/release/456");
    expect(
      screen.getByRole("group", { name: "Release card actions" }),
    ).toBeInTheDocument();
  });

  it("shows a spinner on the add to queue button while fetching release details", async () => {
    const release = releaseFactory.withTitle("Test Album", 249504);
    const user = userEvent.setup();
    let resolveFetch!: (
      value: ReturnType<
        typeof discogsReleaseJsonFactory.withTracklistAndVideos
      >,
    ) => void;
    const fetchPromise = new Promise<
      ReturnType<typeof discogsReleaseJsonFactory.withTracklistAndVideos>
    >((resolve) => {
      resolveFetch = resolve;
    });

    po.mockApiHelpers.discogsRelease.mockReturnValue(fetchPromise);

    po.renderReleaseCard({ release, onReleaseClick: jest.fn() });

    await user.click(
      screen.getByRole("button", {
        name: "Add Test Album to queue",
      }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("progressbar", {
          name: "Loading release",
          hidden: true,
        }),
      ).toBeInTheDocument();
    });

    resolveFetch(discogsReleaseJsonFactory.withTracklistAndVideos());

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Test Album is already in the queue",
        }),
      ).toBeDisabled();
    });

    expect(po.mockToastSuccess).toHaveBeenCalledWith("Added 1 track to queue", {
      position: "bottom-center",
    });
  });

  it("shows an error toast when the release has no playable tracks", async () => {
    const release = releaseFactory.withTitle("No Video Album", 888001);
    const user = userEvent.setup();

    po.mockApiHelpers.discogsRelease.mockResolvedValue(
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: 888001,
        videos: [],
      }),
    );

    po.renderReleaseCard({ release, onReleaseClick: jest.fn() });

    await user.click(
      screen.getByRole("button", {
        name: "Add No Video Album to queue",
      }),
    );

    await waitFor(() => {
      expect(po.mockToastError).toHaveBeenCalledWith(
        "No playable tracks to queue",
        { position: "bottom-center" },
      );
    });

    expect(
      screen.getByRole("button", {
        name: "Add No Video Album to queue",
      }),
    ).toBeEnabled();
  });

  it("adds all playable tracks to the queue from the overlay button", async () => {
    const release = releaseFactory.withTitle("Test Album", 249504);
    const user = userEvent.setup();

    po.renderReleaseCard({ release, onReleaseClick: jest.fn() });

    await user.click(
      screen.getByRole("button", {
        name: "Add Test Album to queue",
      }),
    );

    await waitFor(() => {
      expect(po.mockApiHelpers.discogsRelease).toHaveBeenCalledWith("249504", {
        publicShare: false,
      });
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Test Album is already in the queue",
        }),
      ).toBeDisabled();
    });

    expect(po.mockToastSuccess).toHaveBeenCalledWith("Added 1 track to queue", {
      position: "bottom-center",
    });
  });

  it("opens Discogs when title is clicked even if onReleaseClick is provided", async () => {
    const release = releaseFactory.withTitle("Test Release", 456);
    const onReleaseClick = jest.fn();
    const user = userEvent.setup();

    po.renderReleaseCard({ release, onReleaseClick });

    const titleLink = screen.getByRole("link", {
      name: "Test Release",
    });

    expect(titleLink).toHaveAttribute(
      "href",
      "https://www.discogs.com/release/456",
    );

    await user.click(titleLink);

    expect(onReleaseClick).not.toHaveBeenCalled();
  });

  it("portals the crate menu to document.body", async () => {
    po.renderReleaseCard({ release: releaseFactory.withEmptyNotes() });

    await waitFor(() => {
      expect(po.mockApiHelpers.crates).toHaveBeenCalled();
    });

    await openReleaseCrateMenu();

    expectReleaseCrateMenuInlineWithTrigger();
  });
});
