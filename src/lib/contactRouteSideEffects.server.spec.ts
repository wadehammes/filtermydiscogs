import { beforeEach, describe, expect, it } from "@jest/globals";
import type { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { getMockedExport } from "src/tests/mocks/getMockedExport";

jest.mock("src/lib/api-helpers");

const mockLogSanitizedApiRouteFailure = getMockedExport<
  typeof logSanitizedApiRouteFailure
>("src/lib/api-helpers", "logSanitizedApiRouteFailure");

describe("runContactRouteSideEffect", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("logs sanitized failures without rejecting the route response", async () => {
    const { runContactRouteSideEffect } = await import(
      "src/lib/contactRouteSideEffects.server"
    );
    const rejection = new Error("Resend failed");
    const promise = Promise.reject(rejection);

    runContactRouteSideEffect(
      promise,
      "Contact form email failed:",
      "/api/public/contact",
    );

    await promise.catch(() => undefined);

    expect(mockLogSanitizedApiRouteFailure).toHaveBeenCalledWith(
      "/api/public/contact",
      rejection,
      "Contact form email failed:",
    );
  });
});
