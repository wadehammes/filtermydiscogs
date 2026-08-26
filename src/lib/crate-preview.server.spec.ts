import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { crateReleaseFactory } from "src/tests/factories/CrateRelease.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let fetchPublicCrateCoverThumbUrls: typeof import("src/lib/crate-preview.server")["fetchPublicCrateCoverThumbUrls"];
let fetchCratePreviewThumbs: typeof import("src/lib/crate-preview.server")["fetchCratePreviewThumbs"];
let mockCrateReleasesAll: jest.MockedFunction<
  DbModule["orm"]["CrateReleases"]["all"]
>;

describe("crate-preview.server", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const [serverModule, db] = await Promise.all([
      import("src/lib/crate-preview.server"),
      import("src/lib/db"),
    ]);
    fetchPublicCrateCoverThumbUrls =
      serverModule.fetchPublicCrateCoverThumbUrls;
    fetchCratePreviewThumbs = serverModule.fetchCratePreviewThumbs;
    mockCrateReleasesAll = jest.mocked(db.orm.CrateReleases.all);
  });

  it("fetchCratePreviewThumbs returns up to three preview thumbs per crate from ranked release rows", async () => {
    const releaseA = releaseFactory.withDisplayDefaults({
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://example.com/a1.jpg",
        cover_image: "",
      },
    });
    const releaseB = releaseFactory.withDisplayDefaults({
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://example.com/b1.jpg",
        cover_image: "",
      },
    });

    mockCrateReleasesAll.mockResolvedValue([
      crateReleaseFactory.previewQueryRow("crate-a", releaseA),
      crateReleaseFactory.previewQueryRow("crate-b", releaseB),
    ] as Awaited<ReturnType<typeof mockCrateReleasesAll>>);

    const thumbs = await fetchCratePreviewThumbs({
      userId: 7,
      crateIds: ["crate-a", "crate-b"],
    });

    expect(mockCrateReleasesAll).toHaveBeenCalledTimes(1);
    expect(thumbs.get("crate-a")).toEqual(["https://example.com/a1.jpg"]);
    expect(thumbs.get("crate-b")).toEqual(["https://example.com/b1.jpg"]);
  });

  it("fetchPublicCrateCoverThumbUrls loads crate releases in sort order and returns up to four thumb urls", async () => {
    const releaseOne = releaseFactory.withDisplayDefaults({
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://example.com/1.jpg",
        cover_image: "",
      },
    });
    const releaseTwo = releaseFactory.withDisplayDefaults({
      basic_information: {
        ...releaseFactory.build().basic_information,
        thumb: "https://example.com/2.jpg",
        cover_image: "",
      },
    });

    mockCrateReleasesAll.mockResolvedValue([
      crateReleaseFactory.releaseDataOnlyFindManyRow(releaseOne),
      crateReleaseFactory.releaseDataOnlyFindManyRow(releaseTwo),
    ] as Awaited<ReturnType<typeof mockCrateReleasesAll>>);

    await expect(
      fetchPublicCrateCoverThumbUrls({
        userId: 9,
        crateId: "11111111-2222-3333-4444-555555555555",
      }),
    ).resolves.toEqual([
      "https://example.com/1.jpg",
      "https://example.com/2.jpg",
    ]);

    expect(mockCrateReleasesAll).toHaveBeenCalledTimes(1);
  });
});
