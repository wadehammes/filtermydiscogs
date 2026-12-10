import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import { resolveAxeDevEnabled } from "src/lib/axe/resolveAxeDevEnabled";

describe("resolveAxeDevEnabled", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_AXE_DEV;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it("when NODE_ENV is development and NEXT_PUBLIC_AXE_DEV is unset, returns true", () => {
    const env = process.env as Record<string, string | undefined>;
    env.NODE_ENV = "development";

    expect(resolveAxeDevEnabled()).toBe(true);
  });

  it("when NODE_ENV is production, returns false even if NEXT_PUBLIC_AXE_DEV is 1", () => {
    const env = process.env as Record<string, string | undefined>;
    env.NODE_ENV = "production";
    env.NEXT_PUBLIC_AXE_DEV = "1";

    expect(resolveAxeDevEnabled()).toBe(false);
  });

  it("when NEXT_PUBLIC_AXE_DEV is 0, returns false in development", () => {
    const env = process.env as Record<string, string | undefined>;
    env.NODE_ENV = "development";
    env.NEXT_PUBLIC_AXE_DEV = "0";

    expect(resolveAxeDevEnabled()).toBe(false);
  });
});
