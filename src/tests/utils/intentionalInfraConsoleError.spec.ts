import { describe, expect, it } from "@jest/globals";
import { isIntentionalInfraConsoleErrorMessage } from "src/tests/utils/intentionalInfraConsoleError";

describe("isIntentionalInfraConsoleErrorMessage", () => {
  it("matches public-share infra failure logs covered by server specs", () => {
    expect(
      isIntentionalInfraConsoleErrorMessage(
        "Failed to load public crate page data for 11111111-2222-3333-4444-555555555555:",
      ),
    ).toBe(true);
    expect(
      isIntentionalInfraConsoleErrorMessage(
        "Failed to resolve canonical owner public crate seed ids:",
      ),
    ).toBe(true);
  });

  it("does not match unrelated application errors", () => {
    expect(
      isIntentionalInfraConsoleErrorMessage("Discogs API non-OK response:"),
    ).toBe(false);
  });
});
