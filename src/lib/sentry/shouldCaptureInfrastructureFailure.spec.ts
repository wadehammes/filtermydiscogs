import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import { shouldCaptureInfrastructureFailure } from "src/lib/sentry/shouldCaptureInfrastructureFailure";

describe("shouldCaptureInfrastructureFailure", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("skips transient pool errors outside production", () => {
    process.env.VERCEL_ENV = "preview";

    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        { code: "ECONNRESET" },
        { source: "pool" },
      ),
    ).toBe(false);
  });

  it("skips transient pool errors in production when the pool recycles idle connections", () => {
    process.env.VERCEL_ENV = "production";
    delete process.env.SENTRY_ENVIRONMENT;
    delete process.env.NEXT_PUBLIC_VERCEL_ENV;

    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        { code: "ECONNRESET" },
        { source: "pool" },
      ),
    ).toBe(false);
    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        new Error("database removed"),
        { source: "pool" },
      ),
    ).toBe(false);
  });

  it("captures non-pool database failures in preview", () => {
    process.env.VERCEL_ENV = "preview";

    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        { code: "ECONNRESET" },
        { source: "initial_health_check" },
      ),
    ).toBe(true);
  });

  it("treats common pg pool connection reset codes as transient", () => {
    process.env.VERCEL_ENV = "preview";

    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        { code: "ETIMEDOUT" },
        { source: "pool" },
      ),
    ).toBe(false);
    expect(
      shouldCaptureInfrastructureFailure("database", new Error("boom"), {
        source: "pool",
      }),
    ).toBe(true);
  });

  it("skips transient pg_pool connection timeouts the same way as pool source", () => {
    process.env.VERCEL_ENV = "production";

    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        new Error("Connection terminated due to connection timeout"),
        { source: "pg_pool" },
      ),
    ).toBe(false);
    expect(
      shouldCaptureInfrastructureFailure("database", new Error("boom"), {
        source: "pg_pool",
      }),
    ).toBe(true);
  });

  it("skips pool message-only transient connection errors outside production", () => {
    process.env.VERCEL_ENV = "preview";

    expect(
      shouldCaptureInfrastructureFailure(
        "database",
        new Error("Connection terminated unexpectedly"),
        { source: "pool" },
      ),
    ).toBe(false);
  });
});
