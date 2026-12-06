import { describe, expect, it } from "@jest/globals";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { createCrateResponseFactory } from "src/tests/factories/CreateCrateResponse.factory";
import { fetchCratesWireResponseFactory } from "src/tests/factories/FetchCratesWireResponse.factory";
import { publicCrateFlatApiResponseFactory } from "src/tests/factories/PublicCrateFlatApiResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { releaseCrateMembershipPutResponseFactory } from "src/tests/factories/ReleaseCrateMembershipPutResponse.factory";
import { releaseCrateMembershipResponseFactory } from "src/tests/factories/ReleaseCrateMembershipResponse.factory";
import {
  jsonRoundTrip,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  createCrate,
  fetchCrate,
  fetchCrates,
  fetchPublicCrate,
  fetchReleaseCrateMembership,
  setReleaseCrateMembership,
} from "./crates";

describe("fetchCrates", () => {
  it("returns crates from the data field", async () => {
    const crates = [crateWithCountFactory.build()];
    mockFetchJsonOnce(
      "get",
      "/api/crates?all=true",
      fetchCratesWireResponseFactory.withDataField(crates),
    );

    await expect(fetchCrates()).resolves.toEqual({
      crates: jsonRoundTrip(crates),
    });
  });

  it("falls back to the crates field", async () => {
    const crates = [crateWithCountFactory.build()];
    mockFetchJsonOnce(
      "get",
      "/api/crates?all=true",
      fetchCratesWireResponseFactory.withCratesField(crates),
    );

    await expect(fetchCrates()).resolves.toEqual({
      crates: jsonRoundTrip(crates),
    });
  });
});

describe("fetchPublicCrate", () => {
  it("wraps flat releases with sort order", async () => {
    const release = releaseFactory.build();
    const wire = publicCrateFlatApiResponseFactory.build({
      releases: [release],
    });
    mockFetchJsonOnce("get", "/api/crates/public/crate-1?all=true", wire);

    const result = await fetchPublicCrate("crate-1");

    expect(result.releases).toHaveLength(1);
    expect(result.releases[0]?.release).toEqual(jsonRoundTrip(release));
    expect(result.releases[0]?.sort_order).toBe(1000);
    expect(result.markers).toEqual([]);
  });

  it("throws when the crate is private or missing", async () => {
    mockFetchErrorOnce("get", "/api/crates/public/missing?all=true", 404);

    await expect(fetchPublicCrate("missing")).rejects.toThrow(
      "Crate not found or is private",
    );
  });
});

describe("fetchReleaseCrateMembership", () => {
  it("returns membership crate ids", async () => {
    const body = releaseCrateMembershipResponseFactory.build({
      crateIds: ["a", "b"],
    });
    mockFetchJsonOnce("get", "/api/crates/membership/instance-1", body);

    await expect(fetchReleaseCrateMembership("instance-1")).resolves.toEqual(
      body,
    );
  });
});

describe("setReleaseCrateMembership", () => {
  it("puts membership for a release", async () => {
    const release = releaseFactory.build();
    const body = releaseCrateMembershipPutResponseFactory.forCrateIds([
      "crate-1",
    ]);
    mockFetchJsonOnce("put", "/api/crates/membership/instance-1", body);

    await expect(
      setReleaseCrateMembership("instance-1", {
        crateIds: ["crate-1"],
        release,
      }),
    ).resolves.toEqual(body);
  });

  it("surfaces API error messages", async () => {
    mockFetchErrorOnce("put", "/api/crates/membership/instance-1", 400, {
      error: "Invalid crate",
    });

    await expect(
      setReleaseCrateMembership("instance-1", {
        crateIds: [],
        release: releaseFactory.build(),
      }),
    ).rejects.toThrow("Invalid crate");
  });
});

describe("fetchCrate", () => {
  it("returns owner crate detail", async () => {
    const detail = crateWithReleasesResponseFactory.build();
    mockFetchJsonOnce("get", `/api/crates/${detail.crate.id}?all=true`, detail);

    await expect(fetchCrate(detail.crate.id)).resolves.toEqual(
      jsonRoundTrip(detail),
    );
  });
});

describe("createCrate", () => {
  it("creates a crate", async () => {
    const createResponse = createCrateResponseFactory.build();
    mockFetchJsonOnce("post", "/api/crates", createResponse);

    await expect(createCrate("New crate")).resolves.toEqual({
      crate: jsonRoundTrip(createResponse.crate),
    });
  });
});
