import { describe, expect, it } from "@jest/globals";
import { mutationSuccessFactory } from "src/tests/factories/MutationSuccess.factory";
import {
  expectLastFetchCalledWith,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { dismissSupportProjectToast } from "./userSupportToast";

describe("dismissSupportProjectToast", () => {
  it("posts to the dismiss route and returns success", async () => {
    mockFetchJsonOnce(
      "post",
      "/api/user/support-toast/dismiss",
      mutationSuccessFactory.build(),
    );

    await expect(dismissSupportProjectToast()).resolves.toEqual({
      success: true,
    });

    expectLastFetchCalledWith("/api/user/support-toast/dismiss", {
      method: "POST",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
    });
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("post", "/api/user/support-toast/dismiss", 500);

    await expect(dismissSupportProjectToast()).rejects.toThrow(
      "Fetch failed: 500 Internal Server Error",
    );
  });
});
