import { describe, expect, it } from "@jest/globals";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  buildPublicCrateSeoSummary,
  collectPublicCrateFacetHighlights,
  discogsReleasesForPublicCrateSeo,
  formatPublicCrateFacetLine,
  formatPublicCrateFacetTagsLine,
  listPublicCrateFacetPillLabels,
} from "src/utils/buildPublicCrateFacetSummary";

describe("buildPublicCrateFacetSummary", () => {
  it("when releases share genres and artists, surfaces top facet highlights", () => {
    const sharedArtist = "Miles Davis";
    const releases = [
      releaseFactory.build({
        basic_information: {
          title: "Kind of Blue",
          year: 1959,
          genres: ["Jazz"],
          styles: ["Modal"],
          artists: [{ name: sharedArtist, join: "", anv: "", role: "" }],
          labels: [{ name: "Columbia", catno: "CL 1355", id: 1 }],
        },
      }),
      releaseFactory.build({
        basic_information: {
          title: "Bitches Brew",
          year: 1970,
          genres: ["Jazz"],
          styles: ["Fusion"],
          artists: [{ name: sharedArtist, join: "", anv: "", role: "" }],
          labels: [{ name: "Columbia", catno: "GP 26", id: 1 }],
        },
      }),
      releaseFactory.build({
        basic_information: {
          title: "Random Access Memories",
          year: 2013,
          genres: ["Electronic"],
          styles: ["Disco"],
          artists: [{ name: "Daft Punk", join: "", anv: "", role: "" }],
          labels: [{ name: "Columbia", catno: "88883716861", id: 1 }],
        },
      }),
    ];

    const highlights = collectPublicCrateFacetHighlights(releases);

    expect(highlights.genres).toEqual(
      expect.arrayContaining(["Jazz", "Electronic"]),
    );
    expect(highlights.artists[0]).toBe(sharedArtist);
    expect(highlights.labels[0]).toBe("Columbia");

    const facetLine = formatPublicCrateFacetLine(highlights, releases);

    expect(facetLine).toContain("rooted in Jazz and Electronic");
    expect(facetLine).toContain("featuring Miles Davis");
    expect(facetLine).toContain("from Columbia");
    expect(facetLine).toContain("spanning the 1950s through the 2010s");
  });

  it("when username and releases are present, builds intro, facets, and release lines", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "Selected Ambient Works",
        year: 1992,
        genres: ["Electronic"],
        styles: ["Ambient"],
        artists: [{ name: "Aphex Twin", join: "", anv: "", role: "" }],
        labels: [{ name: "Apollo", catno: "AMB 3922", id: 1 }],
      },
    });

    const summary = buildPublicCrateSeoSummary({
      crateName: "Night drives",
      username: "collector",
      totalReleaseCount: 1,
      releases: [release],
    });

    expect(summary.intro).toContain("rooted in Electronic with Ambient styles");
    expect(summary.intro).toContain("with releases from 1992");
    expect(summary.intro).toContain("featuring Aphex Twin");
    expect(summary.facetTagsLine).toContain("Ambient");
    expect(summary.facetLine).toContain("Ambient");
    expect(summary.facetHighlights.genres).toEqual(
      expect.arrayContaining(["Electronic"]),
    );
    expect(summary.releaseLines[0]?.text).toBe(
      "Aphex Twin — Selected Ambient Works (1992)",
    );
  });

  it("when only styles are present, uses the centered-on phrasing", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "Ambient Works",
        year: 1992,
        genres: [],
        styles: ["Ambient", "IDM"],
        artists: [],
        labels: [],
      },
    });
    const highlights = collectPublicCrateFacetHighlights([release]);

    expect(formatPublicCrateFacetLine(highlights, [release])).toContain(
      "centered on Ambient and IDM",
    );
  });

  it("when years fall in one decade, uses a numeric year span phrase", () => {
    const releases = [
      releaseFactory.build({
        basic_information: {
          title: "A",
          year: 1992,
          genres: ["Electronic"],
          styles: [],
          artists: [],
          labels: [],
        },
      }),
      releaseFactory.build({
        basic_information: {
          title: "B",
          year: 1998,
          genres: ["Electronic"],
          styles: [],
          artists: [],
          labels: [],
        },
      }),
    ];
    const highlights = collectPublicCrateFacetHighlights(releases);

    expect(formatPublicCrateFacetLine(highlights, releases)).toContain(
      "spanning 1992 to 1998",
    );
  });

  it("maps crate release items to discogs releases for SEO", () => {
    const payload = crateWithReleasesResponseFactory.build(
      {},
      { releaseCount: 2 },
    );

    expect(discogsReleasesForPublicCrateSeo(payload.releases)).toHaveLength(2);
  });

  it("builds deduped facet pill labels and a tags line", () => {
    const highlights = {
      genres: ["Jazz", "Jazz"],
      styles: ["Modal"],
      formats: ["Vinyl"],
      artists: ["Miles Davis"],
      labels: ["Columbia"],
    };

    expect(listPublicCrateFacetPillLabels(highlights)).toEqual(
      expect.arrayContaining([
        "Jazz",
        "Modal",
        "Vinyl",
        "Miles Davis",
        "Columbia",
      ]),
    );
    expect(formatPublicCrateFacetTagsLine(highlights)).toContain("Jazz");
    expect(
      formatPublicCrateFacetTagsLine({
        genres: [],
        styles: [],
        formats: [],
        artists: [],
        labels: [],
      }),
    ).toBeNull();
  });

  it("when a release has no artist, still lists the title without a year suffix", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "Untitled",
        year: 0,
        genres: [],
        styles: [],
        artists: [],
        labels: [],
      },
    });

    const summary = buildPublicCrateSeoSummary({
      crateName: "Instrumentals",
      username: null,
      totalReleaseCount: 1,
      releases: [release],
    });

    expect(summary.releaseLines).toEqual([{ text: "Untitled" }]);
  });

  it("when only genres are present, uses rooted-in phrasing without styles", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "A",
        year: 0,
        genres: ["Rock"],
        styles: [],
        artists: [],
        labels: [],
      },
    });
    const highlights = collectPublicCrateFacetHighlights([release]);

    expect(formatPublicCrateFacetLine(highlights, [release])).toContain(
      "rooted in Rock",
    );
    expect(formatPublicCrateFacetLine(highlights, [release])).not.toContain(
      "styles",
    );
  });

  it("when formats and labels exist, adds on-format and from-label segments", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "LP",
        year: 1980,
        genres: [],
        styles: ["Post-Punk"],
        artists: [{ name: "Joy Division", join: "", anv: "", role: "" }],
        labels: [{ name: "Factory", catno: "FAC 33", id: 1 }],
        formats: [{ name: "Vinyl", qty: "1", descriptions: ["LP", "Album"] }],
      },
    });
    const highlights = collectPublicCrateFacetHighlights([release]);

    const line = formatPublicCrateFacetLine(highlights, [release]);

    expect(line).toContain("centered on Post-Punk");
    expect(line).toMatch(/on (Vinyl|LP|Album)/);
    expect(line).toContain("from Factory");
    expect(line).toContain("with releases from 1980");
  });

  it("prefers artist ANV values when counting facet highlights", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "Track",
        year: 0,
        genres: [],
        styles: [],
        artists: [{ name: "Long Name", join: "", anv: "LN", role: "" }],
        labels: [],
      },
    });

    expect(collectPublicCrateFacetHighlights([release]).artists).toEqual([
      "LN",
    ]);
  });

  it("skips releases without basic_information when collecting facets", () => {
    const release = releaseFactory.withoutBasicInformation();

    expect(collectPublicCrateFacetHighlights([release])).toEqual({
      genres: [],
      styles: [],
      artists: [],
      labels: [],
      formats: [],
    });
  });

  it("when totalReleaseCount is plural, browse intro uses releases wording", () => {
    const summary = buildPublicCrateSeoSummary({
      crateName: "Big crate",
      username: null,
      totalReleaseCount: 2,
      releases: [],
    });

    expect(summary.intro).toContain("2 releases");
  });

  it("filters release lines with blank titles", () => {
    const release = releaseFactory.build({
      basic_information: {
        title: "   ",
        year: 1990,
        genres: [],
        styles: [],
        artists: [{ name: "Artist", join: "", anv: "", role: "" }],
        labels: [],
      },
    });

    const summary = buildPublicCrateSeoSummary({
      crateName: "Crate",
      username: null,
      totalReleaseCount: 1,
      releases: [release],
    });

    expect(summary.releaseLines).toEqual([]);
  });

  it("when there are no releases, omits facet line and release list", () => {
    const summary = buildPublicCrateSeoSummary({
      crateName: "Empty",
      username: null,
      totalReleaseCount: 0,
      releases: [],
    });

    expect(summary.facetLine).toBeNull();
    expect(summary.releaseLines).toEqual([]);
    expect(summary.intro).toBe("Shared Discogs crate on FilterMyDisco.gs.");
  });
});
