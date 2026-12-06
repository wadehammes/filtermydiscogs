import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { createCrateResponseFactory } from "src/tests/factories/CreateCrateResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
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
  removeReleaseFromCrate,
  setReleasePackedInCrate,
  syncCrates,
  updateCrate,
} from "./endpoints/crates";

describe("fetchCrates", () => {
  it("fetches crates successfully", async () => {
    const crates = crateWithCountFactory.buildList(3);
    mockFetchJsonOnce("get", "/api/crates", { data: crates });

    const result = await fetchCrates();

    expect(result).toEqual({ crates: jsonRoundTrip(crates) });
    expectLastFetchCalledWith("/api/crates?all=true", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/crates", 401);

    await expect(fetchCrates()).rejects.toThrow("HTTP error! status: 401");
  });
});

describe("fetchCrate", () => {
  it("fetches crate successfully", async () => {
    const crateId = "crate-123";
    const crate = crateFactory.build({ id: crateId });
    const mockCrate = crateWithReleasesResponseFactory.withReleases(
      crate,
      releaseFactory.buildList(5),
    );
    mockFetchJsonOnce("get", "/api/crates/:crateId", mockCrate);

    const result = await fetchCrate(crateId);

    expect(result).toEqual(jsonRoundTrip(mockCrate));
    expectLastFetchCalledWith(`/api/crates/${crateId}?all=true`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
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

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("put", "/api/crates/:crateId", 404);

    await expect(updateCrate("crate-123", { name: "Test" })).rejects.toThrow(
      "HTTP error! status: 404",
    );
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

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("delete", "/api/crates/:crateId", 404);

    await expect(deleteCrate("crate-123")).rejects.toThrow(
      "HTTP error! status: 404",
    );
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
