import { describe, expect, it } from "@jest/globals";
import { submitPublicContactForm } from "src/api/endpoints/publicContact";
import { publicContactFormBodyFactory } from "src/tests/factories/PublicContactFormBody.factory";
import {
  expectLastFetchCalledWithBody,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";

describe("submitPublicContactForm", () => {
  it("posts the contact form body", async () => {
    const body = publicContactFormBodyFactory.build();
    mockFetchJsonOnce("post", "/api/public/contact", { success: true });

    await expect(submitPublicContactForm(body)).resolves.toEqual({
      success: true,
    });

    await expectLastFetchCalledWithBody("/api/public/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(body),
    });
  });

  it("surfaces API errors", async () => {
    mockFetchErrorOnce("post", "/api/public/contact", 400, {
      error: "Invalid JSON body",
    });

    await expect(
      submitPublicContactForm(publicContactFormBodyFactory.build()),
    ).rejects.toThrow("Invalid JSON body");
  });
});
