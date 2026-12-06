import { describe, expect, it } from "@jest/globals";
import { interpretCollectionCommandResponseFactory } from "src/tests/factories/InterpretCollectionCommandResponse.factory";
import {
  expectLastFetchCalledWithBody,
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
});
