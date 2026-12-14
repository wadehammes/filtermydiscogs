import { afterEach, describe, expect, it } from "@jest/globals";
import { NextRequest } from "next/server";
import { verifyCronSecretFromRequest } from "src/lib/cron-auth";

describe("verifyCronSecretFromRequest", () => {
  const previousCronSecret = process.env.CRON_SECRET;

  afterEach(() => {
    process.env.CRON_SECRET = previousCronSecret;
  });

  it("when CRON_SECRET is unset, returns false", () => {
    delete process.env.CRON_SECRET;

    const request = new NextRequest(
      "http://localhost/api/cron/morning-brief-pulse",
      {
        headers: { authorization: "Bearer test" },
      },
    );

    expect(verifyCronSecretFromRequest(request)).toBe(false);
  });

  it("when authorization header is missing, returns false", () => {
    process.env.CRON_SECRET = "cron-test-secret";

    const request = new NextRequest(
      "http://localhost/api/cron/morning-brief-pulse",
    );

    expect(verifyCronSecretFromRequest(request)).toBe(false);
  });

  it("when authorization is not a Bearer token, returns false", () => {
    process.env.CRON_SECRET = "cron-test-secret";

    const request = new NextRequest(
      "http://localhost/api/cron/morning-brief-pulse",
      {
        headers: { authorization: "Basic cron-test-secret" },
      },
    );

    expect(verifyCronSecretFromRequest(request)).toBe(false);
  });

  it("when bearer token matches CRON_SECRET, returns true", () => {
    process.env.CRON_SECRET = "cron-test-secret";

    const request = new NextRequest(
      "http://localhost/api/cron/morning-brief-pulse",
      {
        headers: { authorization: "Bearer cron-test-secret" },
      },
    );

    expect(verifyCronSecretFromRequest(request)).toBe(true);
  });

  it("when bearer token does not match, returns false", () => {
    process.env.CRON_SECRET = "cron-test-secret";

    const request = new NextRequest(
      "http://localhost/api/cron/morning-brief-pulse",
      {
        headers: { authorization: "Bearer wrong" },
      },
    );

    expect(verifyCronSecretFromRequest(request)).toBe(false);
  });
});
