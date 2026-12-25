import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "src/lib/rate-limit";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/public-crate.server", () => ({
  getPublicCrateMetadataForPage: jest.fn(),
}));

jest.mock("src/lib/sentry/reportApiRouteFailure", () => ({
  reportApiRouteFailure: jest.fn(),
}));

jest.mock("src/lib/sentry/logApiRouteFailure", () => ({
  logApiRouteFailure: jest.fn(),
}));

jest.mock("src/lib/db-audit", () => ({
  auditLog: jest.fn(),
}));

jest.mock("src/lib/auth-request", () => ({
  getVerifiedUserFromRequest: jest.fn(),
  getReadOnlyVerifiedUserFromRequest: jest.fn(),
}));

describe("api-helpers errors rate limit and audit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    for (let userId = 910_000; userId < 910_020; userId += 1) {
      for (let attempt = 0; attempt < 200; attempt += 1) {
        checkRateLimit(userId, false);
        checkRateLimit(userId, true);
      }
    }
  });

  it("when createErrorResponse runs, reports to Sentry and returns private session JSON", async () => {
    const { createErrorResponse } = await import("src/lib/api-helpers");
    const { reportApiRouteFailure } = await import(
      "src/lib/sentry/reportApiRouteFailure"
    );

    const response = createErrorResponse(new Error("Validation failed"), {
      route: "/api/crates",
    });
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body).toEqual({ error: "Validation failed" });
    expect(reportApiRouteFailure).toHaveBeenCalledWith(
      "/api/crates",
      expect.any(Error),
      { status: 500 },
    );
  });

  it("when logSanitizedApiRouteFailure runs, returns sanitized payload and logs the route failure", async () => {
    const { logSanitizedApiRouteFailure } = await import("src/lib/api-helpers");
    const { logApiRouteFailure } = await import(
      "src/lib/sentry/logApiRouteFailure"
    );

    const error = new Error("read ECONNRESET");
    Object.assign(error, { code: "ECONNRESET" });

    const result = logSanitizedApiRouteFailure(
      "/api/public/crates/abc",
      error,
      "Public crate load failed",
    );

    expect(result.status).toBe(503);
    expect(result.message).toContain("Database connection error");
    expect(logApiRouteFailure).toHaveBeenCalledWith(
      "/api/public/crates/abc",
      error,
      "Public crate load failed",
      { status: 503 },
    );
  });

  it("when checkRateLimitWithResponse is under the limit, returns null", async () => {
    const { checkRateLimitWithResponse } = await import("src/lib/api-helpers");

    expect(checkRateLimitWithResponse(910_100, false)).toBeNull();
  });

  it("when checkRateLimitWithResponse exceeds the read limit, returns 429 with retry headers", async () => {
    const { checkRateLimitWithResponse } = await import("src/lib/api-helpers");
    const userId = 910_101;
    const maxReads = Number.parseInt(
      process.env.DB_RATE_LIMIT_MAX || "100",
      10,
    );

    for (let index = 0; index < maxReads; index += 1) {
      checkRateLimit(userId, false);
    }

    const response = checkRateLimitWithResponse(userId, false);

    expect(response).not.toBeNull();
    expect(response?.status).toBe(429);

    const body = await response?.json();
    expect(body?.error).toBe("Rate limit exceeded");
    expect(response?.headers.get("Retry-After")).toBeTruthy();
    expect(response?.headers.get("X-RateLimit-Remaining")).toBe("0");
  });

  it("when auditDatabaseOperation runs, forwards to auditLog", async () => {
    const { auditDatabaseOperation } = await import("src/lib/api-helpers");
    const { auditLog } = await import("src/lib/db-audit");

    auditDatabaseOperation(42, "Crate", "update", "crate-1", { foo: "bar" });

    expect(auditLog).toHaveBeenCalledWith(
      42,
      "UPDATE Crate",
      "Crate",
      "update",
      "crate-1",
      { foo: "bar" },
    );
  });

  it("when getVerifiedUserFromRequestWithRateLimit receives an auth error, returns that error response", async () => {
    const { getVerifiedUserFromRequestWithRateLimit } = await import(
      "src/lib/api-helpers"
    );
    const authRequest = await import("src/lib/auth-request");
    const authError = NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );

    jest
      .mocked(authRequest.getVerifiedUserFromRequest)
      .mockResolvedValue({ error: authError });

    const request = new NextRequest("http://localhost/api/crates");
    const result = await getVerifiedUserFromRequestWithRateLimit(request);

    expect(result).toEqual({ error: authError });
  });

  it("when getVerifiedUserFromRequestWithRateLimit is rate limited after auth, returns 429", async () => {
    const { getVerifiedUserFromRequestWithRateLimit } = await import(
      "src/lib/api-helpers"
    );
    const authRequest = await import("src/lib/auth-request");
    const user = verifiedDiscogsUserFactory.build({ userId: 910_102 });

    jest
      .mocked(authRequest.getVerifiedUserFromRequest)
      .mockResolvedValue({ user });

    const maxReads = Number.parseInt(
      process.env.DB_RATE_LIMIT_MAX || "100",
      10,
    );
    for (let index = 0; index < maxReads; index += 1) {
      checkRateLimit(user.userId, false);
    }

    const request = new NextRequest("http://localhost/api/crates");
    const result = await getVerifiedUserFromRequestWithRateLimit(request);

    expect("error" in result && result.error).toBeTruthy();
    expect(result.error?.status).toBe(429);
  });

  it("when getReadOnlyVerifiedUserFromRequestWithRateLimit succeeds, returns the verified user", async () => {
    const { getReadOnlyVerifiedUserFromRequestWithRateLimit } = await import(
      "src/lib/api-helpers"
    );
    const authRequest = await import("src/lib/auth-request");
    const user = verifiedDiscogsUserFactory.build({ userId: 910_103 });

    jest
      .mocked(authRequest.getReadOnlyVerifiedUserFromRequest)
      .mockResolvedValue({ user });

    const request = new NextRequest("http://localhost/api/crates");
    const result =
      await getReadOnlyVerifiedUserFromRequestWithRateLimit(request);

    expect(result).toEqual({ user });
  });

  it("when sanitizeError sees a Prisma init message in development, returns DB_NOT_INITIALIZED", async () => {
    const { sanitizeError } = await import("src/lib/api-helpers");
    const env = process.env as Record<string, string | undefined>;
    const previousNodeEnv = env.NODE_ENV;
    env.NODE_ENV = "development";

    const result = sanitizeError(
      new Error("Cannot find module '@prisma/orm-postgres'"),
    );

    expect(result).toEqual({
      message: "Database not initialized",
      code: "DB_NOT_INITIALIZED",
      status: 503,
    });

    env.NODE_ENV = previousNodeEnv;
  });
});
