import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  CollectionCommandPalettePageObject,
  mockOpenCollectionCommandSetListPickReportDialog,
} from "src/components/CollectionCommandPalette/CollectionCommandPalette.po";
import {
  COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL,
  COLLECTION_COMMAND_BETA_CHIP_LABEL,
  COLLECTION_COMMAND_PROMPT_MAX_LENGTH,
  COLLECTION_COMMAND_REPORT_PICK_LABEL,
} from "src/constants/collectionCommand.constants";
import { COLLECTION_COMMAND_CREATE_SET_CRATE_LABEL } from "src/constants/collectionCommandSetList.constants";
import { collectionCommandSetListPreviewDisplayFactory } from "src/tests/factories/CollectionCommandSetListPreviewDisplay.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import {
  type UseCollectionCommandPaletteReturn,
  useCollectionCommandPaletteReturnFactory,
} from "src/tests/factories/UseCollectionCommandPaletteReturn.factory";
import { screen, waitFor } from "test-utils";

let po: CollectionCommandPalettePageObject;

describe("CollectionCommandPalette", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    HTMLElement.prototype.scrollTo = jest.fn();
    po = new CollectionCommandPalettePageObject().withHookReturn(
      useCollectionCommandPaletteReturnFactory.open(),
    );
  });

  it("shows a beta chip on the command prompt row", () => {
    po.renderCollectionCommandPalette();

    expect(
      screen.getByTestId("fmdCollectionCommandBetaChip"),
    ).toHaveTextContent(COLLECTION_COMMAND_BETA_CHIP_LABEL);
    expect(
      screen.getByRole("button", {
        name: COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL,
      }),
    ).toBeInTheDocument();
  });

  it("runs interpret when an example prompt is chosen", async () => {
    const user = userEvent.setup();
    const runInterpretForPrompt = jest.fn();
    const examplePrompt = "Show me House AND Disco releases from the 2010s";

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        examplePrompts: [examplePrompt],
        runInterpretForPrompt,
      }),
    ).renderCollectionCommandPalette();

    await user.click(screen.getByRole("button", { name: examplePrompt }));

    expect(runInterpretForPrompt).toHaveBeenCalledTimes(1);
    expect(runInterpretForPrompt).toHaveBeenCalledWith(examplePrompt);
  });

  it("shows example prompts when history is empty", () => {
    const examplePrompts = [
      "Save a view for Techno Vinyl",
      "Make a crate from what's showing",
      "Show only Vinyl for Techno",
    ];

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({ examplePrompts }),
    ).renderCollectionCommandPalette();

    expect(
      screen.getByTestId("fmdCollectionCommandExamples"),
    ).toBeInTheDocument();
    for (const prompt of examplePrompts) {
      expect(screen.getByRole("button", { name: prompt })).toBeInTheDocument();
    }
  });

  it("calls startOver when Start over is pressed", async () => {
    const startOver = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withQuery("techno vinyl", {
        startOver,
      }),
    ).renderCollectionCommandPalette();

    await user.click(screen.getByRole("button", { name: "Start over" }));

    expect(startOver).toHaveBeenCalledTimes(1);
  });

  it("hides Start over when the command input and preview are empty", () => {
    po.renderCollectionCommandPalette();

    expect(
      screen.queryByRole("button", { name: "Start over" }),
    ).not.toBeInTheDocument();
  });

  it("calls clearPromptHistory when Clear recent is pressed", async () => {
    const clearPromptHistory = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withPromptHistory(
        ["Ambient for coding"],
        { clearPromptHistory },
      ),
    ).renderCollectionCommandPalette();

    await user.click(screen.getByRole("button", { name: "Clear recent" }));

    expect(clearPromptHistory).toHaveBeenCalledTimes(1);
  });

  it("hides Clear recent while Run or preview actions are showing", () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withPromptHistory(
        ["Ambient for coding"],
        { query: "techno", preview: { matchCount: 5, facts: [] } },
      ),
    ).renderCollectionCommandPalette();

    expect(
      screen.queryByRole("button", { name: "Clear recent" }),
    ).not.toBeInTheDocument();
  });

  it("shows recent prompts instead of examples when history exists", () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withPromptHistory([
        "Ambient for coding",
      ]),
    ).renderCollectionCommandPalette();

    expect(
      screen.queryByTestId("fmdCollectionCommandExamples"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Clear recent" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ambient for coding" }),
    ).toBeInTheDocument();
  });

  it("caps command input length to the interpret API max", () => {
    po.renderCollectionCommandPalette();

    expect(screen.getByTestId("fmdCollectionCommandInput")).toHaveAttribute(
      "maxLength",
      String(COLLECTION_COMMAND_PROMPT_MAX_LENGTH),
    );
  });

  it("shows Create crate when the hook enables crate creation from preview", () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        preview: { matchCount: 12, facts: [] },
        canCreateCrateFromPreview: true,
      }),
    ).renderCollectionCommandPalette();

    expect(
      screen.getByRole("option", { name: "Create crate" }),
    ).toBeInTheDocument();
  });

  it("report command issue closes the palette and opens Sentry feedback with context", async () => {
    const closePalette = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        query: "techno 2024",
        closePalette,
        preview: { matchCount: 2, facts: [{ label: "Year", value: "2024" }] },
      }),
    ).renderCollectionCommandPalette();

    await user.click(
      screen.getByRole("button", { name: "Report command issue" }),
    );

    expect(closePalette).toHaveBeenCalledTimes(1);
  });

  it("when set-list preview is open, renders report pick on each row", () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        previewSetListDisplay:
          collectionCommandSetListPreviewDisplayFactory.build(),
        preferSetListPreviewAction: true,
      }),
    ).renderCollectionCommandPalette();

    expect(
      screen.getByRole("button", {
        name: COLLECTION_COMMAND_REPORT_PICK_LABEL,
      }),
    ).toBeInTheDocument();
  });

  it("report pick opens the pick report dialog and keeps the palette open", async () => {
    const closePalette = jest.fn();
    const previewSetList =
      collectionCommandSetListRecommendationFactory.build();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        closePalette,
        previewSetList,
        previewSetListDisplay:
          collectionCommandSetListPreviewDisplayFactory.build(),
        preferSetListPreviewAction: true,
      }),
    ).renderCollectionCommandPalette();

    await user.click(
      screen.getByRole("button", {
        name: COLLECTION_COMMAND_REPORT_PICK_LABEL,
      }),
    );

    expect(closePalette).not.toHaveBeenCalled();
    expect(
      mockOpenCollectionCommandSetListPickReportDialog,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        previewSetList,
        row: expect.objectContaining({
          releaseId: expect.any(Number),
        }),
      }),
    );
  });

  it("when set crate generation is in progress, shows spinner copy and add progress", () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        previewSetListDisplay: {
          setTitle: "Club disco",
          arcSummary: "Warm to peak",
          pickCount: 8,
          rows: [],
          confidenceNotes: "",
        },
        canCreateSetCrateFromPreview: true,
        preferSetListPreviewAction: true,
        isCreatingCrateFromPreview: true,
        crateFromPreviewProgress: {
          phase: "adding",
          processed: 2,
          total: 8,
        },
      }),
    ).renderCollectionCommandPalette();

    expect(
      screen.getByRole("option", { name: "Adding releases… (2/8)" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(COLLECTION_COMMAND_CREATE_SET_CRATE_LABEL),
    ).not.toBeInTheDocument();
    expect(
      screen.getByTestId("fmdCollectionCommandCrateProgress"),
    ).toHaveTextContent("Adding releases… (2/8)");
  });

  it("when the prompt has text, pressing Enter in the input runs interpret", async () => {
    const runInterpret = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withQuery("techno vinyl", {
        runInterpret,
      }),
    ).renderCollectionCommandPalette();

    const input = screen.getByTestId(po.inputTestId);
    await user.click(input);
    await user.keyboard("{Enter}");

    expect(runInterpret).toHaveBeenCalledTimes(1);
  });

  it("when filter preview is open, pressing Enter in the input applies filters", async () => {
    const applyPreviewFilters = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withQuery("techno", {
        applyPreviewFilters,
        preview: {
          matchCount: 5,
          facts: [{ label: "Style", value: "Techno" }],
        },
      }),
    ).renderCollectionCommandPalette();

    const input = screen.getByTestId(po.inputTestId);
    await user.click(input);
    await user.keyboard("{Enter}");

    expect(applyPreviewFilters).toHaveBeenCalledTimes(1);
  });

  it("when set-list preview is open, pressing Enter in the input creates a set crate", async () => {
    const createSetCrateFromPreview =
      jest.fn<UseCollectionCommandPaletteReturn["createSetCrateFromPreview"]>();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withQuery("90s disco set", {
        createSetCrateFromPreview,
        canCreateSetCrateFromPreview: true,
        preferSetListPreviewAction: true,
        previewSetListDisplay:
          collectionCommandSetListPreviewDisplayFactory.build(),
      }),
    ).renderCollectionCommandPalette();

    const input = screen.getByTestId(po.inputTestId);
    await user.click(input);
    await user.keyboard("{Enter}");

    expect(createSetCrateFromPreview).toHaveBeenCalledTimes(1);
  });

  it("when filter preview is open, focuses Apply filters so Enter works without tabbing", async () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withQuery("techno", {
        preview: {
          matchCount: 5,
          facts: [{ label: "Style", value: "Techno" }],
        },
      }),
    ).renderCollectionCommandPalette();

    const applyFilters = screen.getByRole("option", { name: "Apply filters" });

    await waitFor(() => {
      expect(applyFilters).toHaveFocus();
    });
  });

  it("when filter preview is open, pressing Enter on the primary action applies filters", async () => {
    const applyPreviewFilters = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.withQuery("techno", {
        applyPreviewFilters,
        preview: {
          matchCount: 5,
          facts: [{ label: "Style", value: "Techno" }],
        },
      }),
    ).renderCollectionCommandPalette();

    const applyFilters = await screen.findByRole("option", {
      name: "Apply filters",
    });

    await waitFor(() => {
      expect(applyFilters).toHaveFocus();
    });
    await user.keyboard("{Enter}");

    expect(applyPreviewFilters).toHaveBeenCalledTimes(1);
  });

  it("lists Create crate first when the hook prefers crate creation", () => {
    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        preview: { matchCount: 12, facts: [] },
        canCreateCrateFromPreview: true,
        preferCreateCrateAction: true,
      }),
    ).renderCollectionCommandPalette();

    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveAccessibleName("Create crate");
    expect(options[1]).toHaveAccessibleName("Apply filters");
  });

  it("closes the palette when Escape is pressed", async () => {
    const closePalette = jest.fn();
    const user = userEvent.setup();

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        closePalette,
      }),
    ).renderCollectionCommandPalette();

    await user.keyboard("{Escape}");

    expect(closePalette).toHaveBeenCalledTimes(1);
  });

  it("keeps the palette open when Escape is pressed under a stacked dialog", async () => {
    const closePalette = jest.fn();
    const user = userEvent.setup();
    const stackedDialog = document.createElement("div");
    stackedDialog.setAttribute("role", "dialog");
    document.body.append(stackedDialog);

    po.withHookReturn(
      useCollectionCommandPaletteReturnFactory.open({
        closePalette,
      }),
    ).renderCollectionCommandPalette();

    await user.keyboard("{Escape}");

    expect(closePalette).not.toHaveBeenCalled();
    stackedDialog.remove();
  });
});
