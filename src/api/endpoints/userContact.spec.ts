import { describe, expect, it } from "@jest/globals";
import { userContactFactory } from "src/tests/factories/UserContact.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { fetchUserContact, updateUserContact } from "./userContact";

describe("fetchUserContact", () => {
  it("returns contact from the user contact route", async () => {
    const contact = userContactFactory.verifiedEmail({
      email: "user@example.com",
    });
    mockFetchJsonOnce("get", "/api/user/contact", contact);

    await expect(fetchUserContact()).resolves.toEqual(contact);

    expectLastFetchCalledWith("/api/user/contact", {
      method: "GET",
      credentials: "include",
    });
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/user/contact", 401);

    await expect(fetchUserContact()).rejects.toThrow("HTTP error! status: 401");
  });
});

describe("updateUserContact", () => {
  it("patches contact fields", async () => {
    const patch = userContactFactory.emailPatch({
      email: "new@example.com",
      marketingEmailsOptIn: true,
    });
    const updated = userContactFactory.pendingEmailChange({
      pendingEmail: "new@example.com",
      marketingEmailsOptIn: true,
    });
    mockFetchJsonOnce("patch", "/api/user/contact", updated);

    await expect(updateUserContact(patch)).resolves.toEqual(updated);

    await expectLastFetchCalledWithBody("/api/user/contact", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(patch),
    });
  });

  it("throws the API error message when provided", async () => {
    mockFetchErrorOnce("patch", "/api/user/contact", 400, {
      error: "Invalid email address",
    });

    await expect(
      updateUserContact({ email: "bad", resendEmailVerification: true }),
    ).rejects.toThrow("Invalid email address");
  });
});
