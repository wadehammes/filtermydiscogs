import { describe, expect, it } from "@jest/globals";
import { ApiFetchError } from "src/api/apiFetchError";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { interpretCollectionCommandResponseFactory } from "src/tests/factories/InterpretCollectionCommandResponse.factory";
import {
  expectLastFetchCalledWithBody,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { interpretCollectionCommand } from "./collectionCommand";

describe("interpretCollectionCommand", () => {
  it("returns filter intent from the interpret route", async () => {
    const body = interpretCollectionCommandResponseFactory.filterWithStyles([
      "Techno",
    ]);
    mockFetchJsonOnce("post", "/api/collection/interpret-prompt", body);

    await expect(
      interpretCollectionCommand({ prompt: "techno in my collection" }),
    ).resolves.toEqual(body);

    await expectLastFetchCalledWithBody("/api/collection/interpret-prompt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ prompt: "techno in my collection" }),
    });
  });

  it("omits empty optional arrays from the POST body", async () => {
    const body = interpretCollectionCommandResponseFactory.filterWithStyles([
      "Ambient",
    ]);
    mockFetchJsonOnce("post", "/api/collection/interpret-prompt", body);

    await interpretCollectionCommand({
      prompt: "ambient set",
      candidates: [],
      collectionStyleTags: [],
      collectionFormatTags: [],
    });

    await expectLastFetchCalledWithBody("/api/collection/interpret-prompt", {
      method: "POST",
      body: JSON.stringify({ prompt: "ambient set" }),
    });
  });

  it("sends set-list candidates and collection tags when provided", async () => {
    const body = interpretCollectionCommandResponseFactory.setList();
    const candidate = collectionCommandSetListCandidateFactory.build({
      releaseId: 42,
      title: "Album",
      artist: "Artist",
    });
    mockFetchJsonOnce("post", "/api/collection/interpret-prompt", body);

    await interpretCollectionCommand({
      prompt: "pick three for a party",
      candidates: [candidate],
      collectionStyleTags: ["House"],
      collectionFormatTags: ["Vinyl"],
    });

    await expectLastFetchCalledWithBody("/api/collection/interpret-prompt", {
      method: "POST",
      body: JSON.stringify({
        prompt: "pick three for a party",
        candidates: [candidate],
        collectionStyleTags: ["House"],
        collectionFormatTags: ["Vinyl"],
      }),
    });
  });

  it("throws ApiFetchError with the interpret route error message", async () => {
    mockFetchErrorOnce("post", "/api/collection/interpret-prompt", 429, {
      error: "Rate limited",
    });

    const error = await interpretCollectionCommand({
      prompt: "too fast",
    }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiFetchError);
    expect(error).toMatchObject({
      status: 429,
      message: "Rate limited",
    });
  });
});
