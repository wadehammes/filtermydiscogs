import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { createCrateResponseFactory } from "src/tests/factories/CreateCrateResponse.factory";
import { fetchCratesWireResponseFactory } from "src/tests/factories/FetchCratesWireResponse.factory";
import { publicCrateFlatApiResponseFactory } from "src/tests/factories/PublicCrateFlatApiResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { releaseCrateMembershipPutResponseFactory } from "src/tests/factories/ReleaseCrateMembershipPutResponse.factory";
import { releaseCrateMembershipResponseFactory } from "src/tests/factories/ReleaseCrateMembershipResponse.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  jsonRoundTrip,
  mockFetchEmptyOnce,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  addReleaseToCrate,
  clearAllPackedInCrate,
  createCrate,
  deleteCrate,
  fetchCrate,
  fetchCrates,
  fetchPublicCrate,
  fetchReleaseCrateMembership,
  migrateLegacyCrate,
  removeReleaseFromCrate,
  setReleaseCrateMembership,
  setReleasePackedInCrate,
  syncCrates,
  updateCrate,
  updateCrateLayout,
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

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/crates", 401);

    await expect(fetchCrates()).rejects.toThrow("HTTP error! status: 401");
  });
});

describe("fetchPublicCrate", () => {
  it("wraps flat releases, defaults markers, and forwards pagination", async () => {
    const release = releaseFactory.build();
    const wire = publicCrateFlatApiResponseFactory.withPagination({
      releases: [release],
    });
    mockFetchJsonOnce("get", "/api/crates/public/crate-1?all=true", wire);

    const result = await fetchPublicCrate("crate-1");

    expect(result.releases).toHaveLength(1);
    expect(result.releases[0]?.release).toEqual(jsonRoundTrip(release));
    expect(result.releases[0]?.sort_order).toBe(1000);
    expect(result.markers).toEqual([]);
    expect(result.pagination).toEqual(wire.pagination);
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

  it("encodes the instance id in the request path", async () => {
    const body = releaseCrateMembershipResponseFactory.build({ crateIds: [] });
    mockFetchJsonOnce("get", "/api/crates/membership/instance%2F1", body);

    await fetchReleaseCrateMembership("instance/1");

    expectLastFetchCalledWith("/api/crates/membership/instance%2F1", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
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

  it("encodes the instance id on PUT", async () => {
    const release = releaseFactory.build();
    const body = releaseCrateMembershipPutResponseFactory.forCrateIds([]);
    mockFetchJsonOnce("put", "/api/crates/membership/instance%2F9", body);

    await setReleaseCrateMembership("instance/9", {
      crateIds: [],
      release,
    });

    expectLastFetchCalledWith("/api/crates/membership/instance%2F9", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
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

describe("migrateLegacyCrate", () => {
  it("posts legacy releases and returns import counts", async () => {
    const releases = [releaseFactory.build()];
    const body = crateMutationSuccessFactory.migrateLegacy("crate-new", 3, 1);
    mockFetchJsonOnce("post", "/api/crates/migrate", body);

    await expect(migrateLegacyCrate(releases)).resolves.toEqual(body);

    await expectLastFetchCalledWithBody("/api/crates/migrate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ releases }),
    });
  });
});

describe("updateCrateLayout", () => {
  it("puts layout items for a crate", async () => {
    const layout = {
      items: [{ kind: "release" as const, instance_id: "inst-1" }],
    };
    const body = crateMutationSuccessFactory.layoutUpdate();
    mockFetchJsonOnce("put", "/api/crates/crate-1/layout", body);

    await expect(updateCrateLayout("crate-1", layout)).resolves.toEqual(body);

    await expectLastFetchCalledWithBody("/api/crates/crate-1/layout", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(layout),
    });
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

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/crates/:crateId", 404);

    await expect(fetchCrate("crate-123")).rejects.toThrow(
      "HTTP error! status: 404",
    );
  });
});

describe("createCrate", () => {
  it("creates crate successfully", async () => {
    const crateName = "My New Crate";
    const mockCrate = crateFactory.build({ name: crateName });
    mockFetchJsonOnce(
      "post",
      "/api/crates",
      createCrateResponseFactory.forCrate(mockCrate),
    );

    const result = await createCrate(crateName);

    expect(result.crate).toEqual(jsonRoundTrip(mockCrate));
    await expectLastFetchCalledWithBody("/api/crates", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ name: crateName }),
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/crates", 400);

    try {
      await createCrate("Test");
      throw new Error("Expected createCrate to reject");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiFetchError);
      expect(error).toMatchObject({
        status: 400,
        message: "HTTP error! status: 400",
      });
    }
  });

  it("throws API error message when a duplicate crate name returns 409", async () => {
    mockFetchErrorOnce("post", "/api/crates", 409, {
      error: "A crate with this name already exists",
    });

    await expect(createCrate("Weekend favorites")).rejects.toMatchObject({
      status: 409,
      message: "A crate with this name already exists",
    });
  });
});

describe("updateCrate", () => {
  it("updates crate successfully with name", async () => {
    const crateId = "crate-123";
    const updates = { name: "Updated Name" };
    const mockCrate = crateFactory.build({ id: crateId, name: updates.name });
    mockFetchJsonOnce("put", "/api/crates/:crateId", {
      crate: mockCrate,
    });

    const result = await updateCrate(crateId, updates);

    expect(result.crate).toEqual(jsonRoundTrip(mockCrate));
    await expectLastFetchCalledWithBody(`/api/crates/${crateId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(updates),
    });
  });

  it("updates crate successfully with is_default", async () => {
    const crateId = "crate-123";
    const updates = { is_default: true };
    const mockCrate = crateFactory.build({ id: crateId, is_default: true });
    mockFetchJsonOnce("put", "/api/crates/:crateId", {
      crate: mockCrate,
    });

    const result = await updateCrate(crateId, updates);

    expect(result.crate).toEqual(jsonRoundTrip(mockCrate));
    await expectLastFetchCalledWithBody(`/api/crates/${crateId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    });
  });

  it("throws ApiFetchError when response is not ok", async () => {
    mockFetchErrorOnce("put", "/api/crates/:crateId", 404);

    await expect(
      updateCrate("crate-123", { name: "Test" }),
    ).rejects.toMatchObject({
      status: 404,
      message: "HTTP error! status: 404",
    });
  });
});

describe("deleteCrate", () => {
  it("deletes crate successfully", async () => {
    const crateId = "crate-123";
    mockFetchEmptyOnce("delete", "/api/crates/:crateId");

    await deleteCrate(crateId);

    expectLastFetchCalledWith(`/api/crates/${crateId}`, {
      method: "DELETE",
      credentials: "include",
    });
  });

  it("throws ApiFetchError when response is not ok", async () => {
    mockFetchErrorOnce("delete", "/api/crates/:crateId", 404);

    await expect(deleteCrate("crate-123")).rejects.toMatchObject({
      status: 404,
      message: "HTTP error! status: 404",
    });
  });
});

describe("addReleaseToCrate", () => {
  it("adds release to crate successfully", async () => {
    const crateId = "crate-123";
    const release = releaseFactory.build();
    mockFetchJsonOnce(
      "post",
      "/api/crates/:crateId/releases",
      crateMutationSuccessFactory.build(),
    );

    const result = await addReleaseToCrate(crateId, release);

    expect(result).toEqual({ success: true });
    await expectLastFetchCalledWithBody(`/api/crates/${crateId}/releases`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(release),
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/crates/:crateId/releases", 400);

    await expect(
      addReleaseToCrate("crate-123", releaseFactory.build()),
    ).rejects.toThrow("HTTP error! status: 400");
  });
});

describe("removeReleaseFromCrate", () => {
  it("removes release from crate successfully", async () => {
    const crateId = "crate-123";
    const releaseId = "release-456";
    mockFetchJsonOnce(
      "delete",
      "/api/crates/:crateId/releases/:releaseId",
      crateMutationSuccessFactory.build(),
    );

    const result = await removeReleaseFromCrate(crateId, releaseId);

    expect(result).toEqual({ success: true });
    expectLastFetchCalledWith(`/api/crates/${crateId}/releases/${releaseId}`, {
      method: "DELETE",
      credentials: "include",
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce(
      "delete",
      "/api/crates/:crateId/releases/:releaseId",
      404,
    );

    await expect(
      removeReleaseFromCrate("crate-123", "release-456"),
    ).rejects.toThrow("HTTP error! status: 404");
  });
});

describe("setReleasePackedInCrate", () => {
  it("updates packed status successfully", async () => {
    const crateId = "crate-123";
    const releaseId = "release-456";
    mockFetchJsonOnce("patch", "/api/crates/:crateId/releases/:releaseId", {
      ...crateMutationSuccessFactory.build(),
      found_at: "2026-07-27T00:00:00.000Z",
    });

    const result = await setReleasePackedInCrate(crateId, releaseId, true);

    expect(result).toEqual({
      success: true,
      found_at: "2026-07-27T00:00:00.000Z",
    });
    await expectLastFetchCalledWithBody(
      `/api/crates/${crateId}/releases/${releaseId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ found: true }),
      },
    );
  });
});

describe("clearAllPackedInCrate", () => {
  it("clears packed status successfully", async () => {
    const crateId = "crate-123";
    mockFetchJsonOnce(
      "patch",
      "/api/crates/:crateId/releases",
      crateMutationSuccessFactory.clearPacked(2),
    );

    const result = await clearAllPackedInCrate(crateId);

    expect(result).toEqual({
      success: true,
      cleared_count: 2,
    });
    await expectLastFetchCalledWithBody(`/api/crates/${crateId}/releases`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ clear_found: true }),
    });
  });

  it("throws ApiFetchError when response is not ok", async () => {
    mockFetchErrorOnce("patch", "/api/crates/:crateId/releases", 401);

    await expect(clearAllPackedInCrate("crate-123")).rejects.toMatchObject({
      status: 401,
      message: "HTTP error! status: 401",
    });
  });
});

describe("syncCrates", () => {
  it("syncs crates successfully", async () => {
    const collectionInstanceIds = ["id1", "id2", "id3"];
    const mockResponse = crateMutationSuccessFactory.sync(2);
    mockFetchJsonOnce("post", "/api/crates/sync", mockResponse);

    const result = await syncCrates(collectionInstanceIds);

    expect(result).toEqual(mockResponse);
    await expectLastFetchCalledWithBody("/api/crates/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ collectionInstanceIds }),
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/crates/sync", 500);

    await expect(syncCrates(["id1"])).rejects.toThrow(
      "HTTP error! status: 500",
    );
  });

  it("throws CrateSyncError with blocked reason for unsafe sync responses", async () => {
    mockFetchErrorOnce("post", "/api/crates/sync", 400, {
      error:
        "Collection appears incomplete (3 items). Sync requires at least 10 items.",
      collectionSize: 3,
      minRequired: 10,
    });

    await expect(syncCrates(["id1"])).rejects.toMatchObject({
      name: "CrateSyncError",
      status: 400,
      blockedReason: "collection_too_small",
    });
  });
});
