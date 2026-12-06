import { describe, expect, it } from "@jest/globals";
import { donateCheckoutBodyFactory } from "src/tests/factories/DonateCheckoutBody.factory";
import { donateCheckoutResponseFactory } from "src/tests/factories/DonateCheckoutResponse.factory";
import {
  expectLastFetchCalledWithBody,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { createDonateCheckoutSession } from "./donate";

describe("createDonateCheckoutSession", () => {
  it("posts amount and returnTo to the checkout route", async () => {
    const response = donateCheckoutResponseFactory.build({
      url: "https://checkout.stripe.com/c/pay/cs_test_123",
    });
    mockFetchJsonOnce("post", "/api/donate/checkout", response);

    const requestBody = donateCheckoutBodyFactory.build({ returnTo: "about" });
    await expect(
      createDonateCheckoutSession({
        amountCents: requestBody.amountCents,
        returnTo: "about",
      }),
    ).resolves.toEqual(response);

    await expectLastFetchCalledWithBody("/api/donate/checkout", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(requestBody),
    });
  });
});
