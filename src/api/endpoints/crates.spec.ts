import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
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
    mockFetchJsonOnce("get", "/api/crates?all=true", { data: crates });

    await expect(fetchCrates()).resolves.toEqual({
      crates: jsonRoundTrip(crates),
    });
  });

  it("falls back to the crates field", async () => {
    const crates = [crateWithCountFactory.build()];
    mockFetchJsonOnce("get", "/api/crates?all=true", { crates });

    await expect(fetchCrates()).resolves.toEqual({
      crates: jsonRoundTrip(crates),
    });
  });

  it("throws when the list request fails", async () => {
    mockFetchErrorOnce("get", "/api/crates?all=true", 500);

    await expect(fetchCrates()).rejects.toThrow("HTTP error! status: 500");
  });
});

describe("fetchPublicCrate", () => {
  it("wraps flat releases with sort order", async () => {
    const release = releaseFactory.build();
    const crate = crateWithReleasesResponseFactory.build().crate;
    mockFetchJsonOnce("get", "/api/crates/public/crate-1?all=true", {
      crate,
      releases: [release],
    });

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
    const body = { crateIds: ["a", "b"] };
    mockFetchJsonOnce("get", "/api/crates/membership/instance-1", body);

    await expect(fetchReleaseCrateMembership("instance-1")).resolves.toEqual(
      body,
    );
  });
});

describe("setReleaseCrateMembership", () => {
  it("puts membership for a release", async () => {
    const release = releaseFactory.build();
    const body = { success: true, crateIds: ["crate-1"] };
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
    const crate = crateWithReleasesResponseFactory.build().crate;
    mockFetchJsonOnce("post", "/api/crates", { crate });

    await expect(createCrate("New crate")).resolves.toEqual({
      crate: jsonRoundTrip(crate),
    });
  });

  it("throws ApiFetchError when create fails", async () => {
    mockFetchErrorOnce("post", "/api/crates", 409, { error: "Duplicate name" });

    const error = await createCrate("Dup").catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiFetchError);
    expect(error).toMatchObject({ message: "Duplicate name", status: 409 });
  });
});
