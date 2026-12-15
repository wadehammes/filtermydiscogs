import { describe, expect, it } from "@jest/globals";
import { trimmedUserEmailSchema } from "src/lib/validation/email.schemas";

describe("trimmedUserEmailSchema", () => {
  it("when email has surrounding whitespace, trims before validating", () => {
    const result = trimmedUserEmailSchema.safeParse("  fan@example.com  ");

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.data).toBe("fan@example.com");
  });

  it("when email exceeds 320 characters, rejects the value", () => {
    const longLocal = "a".repeat(310);
    const result = trimmedUserEmailSchema.safeParse(`${longLocal}@example.com`);

    expect(result.success).toBe(false);
  });

  it("when email is not a valid address, rejects the value", () => {
    expect(trimmedUserEmailSchema.safeParse("not-email").success).toBe(false);
  });
});
