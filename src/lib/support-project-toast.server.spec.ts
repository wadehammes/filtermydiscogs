import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let mockUsersUpdateAndCount: jest.MockedFunction<
  DbModule["orm"]["Users"]["updateAndCount"]
>;
let mockCountRows: jest.MockedFunction<DbModule["countRows"]>;

let maybeQueueSupportToastAfterFirstCollectionAsk: typeof import("src/lib/support-project-toast.server")["maybeQueueSupportToastAfterFirstCollectionAsk"];
let maybeQueueSupportToastAfterFirstPlaylist: typeof import("src/lib/support-project-toast.server")["maybeQueueSupportToastAfterFirstPlaylist"];
let mergePreservedUserPreferenceMetadata: typeof import("src/lib/support-project-toast.server")["mergePreservedUserPreferenceMetadata"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  mockUsersUpdateAndCount = jest.mocked(db.orm.Users.updateAndCount);
  mockCountRows = jest.mocked(db.countRows);
  const module = await import("src/lib/support-project-toast.server");
  maybeQueueSupportToastAfterFirstCollectionAsk =
    module.maybeQueueSupportToastAfterFirstCollectionAsk;
  maybeQueueSupportToastAfterFirstPlaylist =
    module.maybeQueueSupportToastAfterFirstPlaylist;
  mergePreservedUserPreferenceMetadata =
    module.mergePreservedUserPreferenceMetadata;
});

describe("maybeQueueSupportToastAfterFirstPlaylist", () => {
  it("when the user has more than one playlist, does not queue the toast", async () => {
    mockCountRows.mockResolvedValue(3);

    await expect(maybeQueueSupportToastAfterFirstPlaylist(42)).resolves.toEqual(
      {
        showSupportProjectToast: false,
      },
    );
    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
  });

  it("when the playlist is the user's first, queues the toast with context", async () => {
    mockCountRows.mockResolvedValue(1);
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: {},
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpdateAndCount.mockResolvedValue(1);

    await expect(maybeQueueSupportToastAfterFirstPlaylist(42)).resolves.toEqual(
      {
        showSupportProjectToast: true,
        supportProjectToastContext: "firstPlaylist",
      },
    );
  });

  it("when first playlist engagement was already recorded, does not queue again", async () => {
    mockCountRows.mockResolvedValue(1);
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: {
        _engagement: { firstPlaylistDone: true },
      },
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(maybeQueueSupportToastAfterFirstPlaylist(42)).resolves.toEqual(
      {
        showSupportProjectToast: false,
      },
    );
    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
  });

  it("when the user row is missing, does not queue the toast", async () => {
    mockCountRows.mockResolvedValue(1);
    mockUsersFirst.mockResolvedValue(null);

    await expect(maybeQueueSupportToastAfterFirstPlaylist(42)).resolves.toEqual(
      {
        showSupportProjectToast: false,
      },
    );
    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
  });

  it("when the user dismissed support toasts, does not queue again", async () => {
    mockCountRows.mockResolvedValue(1);
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: true,
      preferences: {},
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(maybeQueueSupportToastAfterFirstPlaylist(42)).resolves.toEqual(
      {
        showSupportProjectToast: false,
      },
    );
    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
  });

  it("when the pending update matches zero rows, does not report a toast", async () => {
    mockCountRows.mockResolvedValue(1);
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: [],
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpdateAndCount.mockResolvedValue(0);

    await expect(maybeQueueSupportToastAfterFirstPlaylist(42)).resolves.toEqual(
      {
        showSupportProjectToast: false,
      },
    );
  });
});

describe("maybeQueueSupportToastAfterFirstCollectionAsk", () => {
  it("when Collection Ask was already used, does not queue again", async () => {
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: {
        _engagement: { collectionAskUsed: true },
      },
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(
      maybeQueueSupportToastAfterFirstCollectionAsk(42),
    ).resolves.toEqual({
      showSupportProjectToast: false,
    });
    expect(mockUsersUpdateAndCount).not.toHaveBeenCalled();
  });

  it("on the first successful ask, marks engagement and queues the toast", async () => {
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: {},
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpdateAndCount.mockResolvedValue(1);

    await expect(
      maybeQueueSupportToastAfterFirstCollectionAsk(42),
    ).resolves.toEqual({
      showSupportProjectToast: true,
      supportProjectToastContext: "collectionAsk",
    });
  });
});

describe("maybeQueueSupportToastAfterFirstSavedView", () => {
  let maybeQueueSupportToastAfterFirstSavedView: typeof import("src/lib/support-project-toast.server")["maybeQueueSupportToastAfterFirstSavedView"];

  beforeEach(async () => {
    const module = await import("src/lib/support-project-toast.server");
    maybeQueueSupportToastAfterFirstSavedView =
      module.maybeQueueSupportToastAfterFirstSavedView;
  });

  it("when the user already has saved views, does not queue the toast", async () => {
    await expect(
      maybeQueueSupportToastAfterFirstSavedView(42, 2, 3),
    ).resolves.toEqual({
      showSupportProjectToast: false,
    });
    expect(mockUsersFirst).not.toHaveBeenCalled();
  });

  it("on the first saved view, queues the toast with context", async () => {
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: {},
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpdateAndCount.mockResolvedValue(1);

    await expect(
      maybeQueueSupportToastAfterFirstSavedView(42, 0, 1),
    ).resolves.toEqual({
      showSupportProjectToast: true,
      supportProjectToastContext: "firstSavedView",
    });
  });
});

describe("maybeQueueSupportToastAfterFirstPublicShare", () => {
  let maybeQueueSupportToastAfterFirstPublicShare: typeof import("src/lib/support-project-toast.server")["maybeQueueSupportToastAfterFirstPublicShare"];

  beforeEach(async () => {
    const module = await import("src/lib/support-project-toast.server");
    maybeQueueSupportToastAfterFirstPublicShare =
      module.maybeQueueSupportToastAfterFirstPublicShare;
  });

  it("when the share did not become public, does not queue", async () => {
    await expect(
      maybeQueueSupportToastAfterFirstPublicShare(42, false),
    ).resolves.toEqual({
      showSupportProjectToast: false,
    });
  });

  it("on the first public share, queues the toast with context", async () => {
    mockUsersFirst.mockResolvedValue({
      supportToastDismissed: false,
      preferences: {},
    } as unknown as Awaited<ReturnType<typeof mockUsersFirst>>);
    mockUsersUpdateAndCount.mockResolvedValue(1);

    await expect(
      maybeQueueSupportToastAfterFirstPublicShare(42, true),
    ).resolves.toEqual({
      showSupportProjectToast: true,
      supportProjectToastContext: "firstPublicShare",
    });
  });
});

describe("resourceBecamePublic", () => {
  let resourceBecamePublic: typeof import("src/lib/support-project-toast.server")["resourceBecamePublic"];

  beforeEach(async () => {
    const module = await import("src/lib/support-project-toast.server");
    resourceBecamePublic = module.resourceBecamePublic;
  });

  it("when private becomes false, reports a public share moment", () => {
    expect(resourceBecamePublic(false, true)).toBe(true);
    expect(resourceBecamePublic(undefined, true)).toBe(false);
    expect(resourceBecamePublic(false, false)).toBe(false);
  });
});

describe("mergePreservedUserPreferenceMetadata", () => {
  it("preserves server engagement metadata when user preferences are saved", async () => {
    const { defaultUserPreferences } = await import(
      "src/lib/user-preferences.server"
    );
    const preferences = defaultUserPreferences();

    const merged = mergePreservedUserPreferenceMetadata(
      {
        _engagement: { collectionAskUsed: true },
        theme: "dark",
      },
      preferences,
    );

    expect(merged).toMatchObject({
      ...preferences,
      _engagement: { collectionAskUsed: true },
    });
  });

  it("when stored preferences are undefined, returns the next preferences only", async () => {
    const { defaultUserPreferences } = await import(
      "src/lib/user-preferences.server"
    );
    const preferences = defaultUserPreferences();

    const merged = mergePreservedUserPreferenceMetadata(undefined, preferences);

    expect(merged).toMatchObject(preferences);
    expect(merged).not.toHaveProperty("_engagement");
  });

  it("when stored preferences have no engagement object, does not add engagement", async () => {
    const { defaultUserPreferences } = await import(
      "src/lib/user-preferences.server"
    );
    const preferences = defaultUserPreferences();

    const merged = mergePreservedUserPreferenceMetadata(
      { theme: "dark" },
      preferences,
    );

    expect(merged).toMatchObject(preferences);
    expect(merged).not.toHaveProperty("_engagement");
  });

  it("when stored engagement is not a JSON object, does not preserve it", async () => {
    const { defaultUserPreferences } = await import(
      "src/lib/user-preferences.server"
    );
    const preferences = defaultUserPreferences();

    const merged = mergePreservedUserPreferenceMetadata(
      { _engagement: "broken" },
      preferences,
    );

    expect(merged).toMatchObject(preferences);
    expect(merged).not.toHaveProperty("_engagement");
  });
});
