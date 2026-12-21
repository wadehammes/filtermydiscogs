import { describe, expect, it } from "@jest/globals";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import { collectionValueFactory } from "src/tests/factories/CollectionValue.factory";
import { discogsCollectionFieldsResponseFactory } from "src/tests/factories/DiscogsCollectionFieldsResponse.factory";
import { mutationSuccessFactory } from "src/tests/factories/MutationSuccess.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  getLastFetchUrl,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
  mockFetchNetworkErrorOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  fetchCollectionFields,
  fetchCollectionValue,
  fetchDiscogsCollection,
  updateCollectionNote,
} from "./collection";

describe("fetchDiscogsCollection", () => {
  it("fetches collection successfully", async () => {
    const mockCollection = collectionFactory.build();
    mockFetchJsonOnce("get", "/api/collection", mockCollection);

    const result = await fetchDiscogsCollection({
      username: "testuser",
      page: 1,
    });

    expect(result).toEqual(mockCollection);
    expectLastFetchCalledWith(
      "/api/collection?page=1&per_page=100&sort=added&sort_order=desc&username=testuser",
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      },
    );
  });

  it("uses default page when not provided", async () => {
    const mockCollection = collectionFactory.build();
    mockFetchJsonOnce("get", "/api/collection", mockCollection);

    await fetchDiscogsCollection({ username: "testuser" });

    expect(getLastFetchUrl()).toMatch(/page=1.*per_page=100/);
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/collection", 500);

    await expect(
      fetchDiscogsCollection({ username: "testuser" }),
    ).rejects.toThrow("HTTP error! status: 500");
  });

  it("uses API error message when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/collection", 502, {
      error:
        "Discogs returned an error (their servers may be overloaded or temporarily down). Try again in a few minutes.",
    });

    await expect(
      fetchDiscogsCollection({ username: "testuser" }),
    ).rejects.toThrow(
      "Discogs returned an error (their servers may be overloaded or temporarily down). Try again in a few minutes.",
    );
  });

  it("throws error on network failure", async () => {
    mockFetchNetworkErrorOnce("get", "/api/collection");

    await expect(
      fetchDiscogsCollection({ username: "testuser" }),
    ).rejects.toThrow("HTTP error! status: 500");
  });
});

describe("fetchCollectionFields", () => {
  it("returns collection fields for the username", async () => {
    const fields = discogsCollectionFieldsResponseFactory.forReleaseNotes();
    mockFetchJsonOnce("get", "/api/collection/fields", fields);

    await expect(fetchCollectionFields("testuser")).resolves.toEqual(fields);

    expectLastFetchCalledWith("/api/collection/fields?username=testuser", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });
});

describe("updateCollectionNote", () => {
  it("posts the note update body", async () => {
    mockFetchJsonOnce(
      "post",
      "/api/collection/instances/9001/fields/1",
      mutationSuccessFactory.build(),
    );

    const result = await updateCollectionNote({
      username: "testuser",
      instanceId: "9001",
      fieldId: 1,
      releaseId: 249504,
      folderId: 1,
      value: "Gatefold sleeve",
    });

    expect(result).toEqual({ success: true });
    await expectLastFetchCalledWithBody(
      "/api/collection/instances/9001/fields/1",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          username: "testuser",
          releaseId: 249504,
          folderId: 1,
          value: "Gatefold sleeve",
        }),
      },
    );
  });
});

describe("fetchCollectionValue", () => {
  it("returns collection value stats", async () => {
    const value = collectionValueFactory.dashboardDefaults();
    mockFetchJsonOnce("get", "/api/collection/value", value);

    await expect(fetchCollectionValue("testuser")).resolves.toEqual(value);

    expectLastFetchCalledWith("/api/collection/value?username=testuser", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });

  it("surfaces the API error field instead of a generic status message", async () => {
    mockFetchErrorOnce("get", "/api/collection/value", 503, {
      error: "Discogs value API is down",
    });

    await expect(fetchCollectionValue("testuser")).rejects.toThrow(
      "Discogs value API is down",
    );
  });
});
