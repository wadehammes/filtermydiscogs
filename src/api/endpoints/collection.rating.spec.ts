import { describe, expect, it } from "@jest/globals";
import { collectionReleaseRatingResponseFactory } from "src/tests/factories/CollectionReleaseRatingResponse.factory";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { clearReleaseRating, updateReleaseRating } from "./collection";

describe("updateReleaseRating", () => {
  it("updates a release rating", async () => {
    const ratingPayload = collectionReleaseRatingResponseFactory.build();
    mockFetchJsonOnce(
      "put",
      "/api/collection/releases/249504/rating",
      ratingPayload,
    );

    const result = await updateReleaseRating({
      username: "testuser",
      releaseId: 249504,
      rating: 5,
    });

    expect(result).toEqual(ratingPayload);
    await expectLastFetchCalledWithBody(
      "/api/collection/releases/249504/rating",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          username: "testuser",
          rating: 5,
        }),
      },
    );
  });
});

describe("clearReleaseRating", () => {
  it("clears a release rating", async () => {
    mockFetchJsonOnce(
      "delete",
      "/api/collection/releases/249504/rating",
      crateMutationSuccessFactory.build(),
    );

    const result = await clearReleaseRating({
      username: "testuser",
      releaseId: 249504,
    });

    expect(result).toEqual({ success: true });
    expectLastFetchCalledWith(
      "/api/collection/releases/249504/rating?username=testuser",
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      },
    );
  });
});
