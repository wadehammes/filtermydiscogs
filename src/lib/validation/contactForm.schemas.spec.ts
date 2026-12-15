import { describe, expect, it } from "@jest/globals";
import {
  contactFormResolverSchema,
  parseContactFormFieldInput,
  publicContactFormBodySchema,
} from "src/lib/validation/contactForm.schemas";
import { publicContactFormBodyFactory } from "src/tests/factories/PublicContactFormBody.factory";

describe("publicContactFormBodySchema", () => {
  it("when the body is built from the factory, accepts trimmed valid contact input", () => {
    const body = publicContactFormBodyFactory.build();

    expect(publicContactFormBodySchema.safeParse(body).success).toBe(true);
  });

  it("when the message is empty after trim, rejects the body", () => {
    const result = publicContactFormBodySchema.safeParse(
      publicContactFormBodyFactory.build({ message: "   " }),
    );

    expect(result.success).toBe(false);
  });
});

describe("contactFormResolverSchema", () => {
  it("when category is missing, reports a category path issue", () => {
    const result = contactFormResolverSchema.safeParse({
      category: "",
      name: "crate-digger",
      email: "fan@example.com",
      message: "Hello",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(
      result.error.issues.some((issue) => issue.path.join(".") === "category"),
    ).toBe(true);
  });

  it("when email is present but invalid, reports an email path issue", () => {
    const result = contactFormResolverSchema.safeParse({
      category: "general",
      name: "crate-digger",
      email: "not-an-email",
      message: "Hello",
    });

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(
      result.error.issues.some((issue) => issue.path.join(".") === "email"),
    ).toBe(true);
  });
});

describe("parseContactFormFieldInput", () => {
  it("when resolver input is valid, returns trimmed public contact body fields", () => {
    const parsed = parseContactFormFieldInput({
      category: "general",
      name: "  vinyl-lover  ",
      email: "  fan@example.com ",
      message: "  Need help  ",
    });

    expect(parsed).toEqual({
      category: "general",
      name: "vinyl-lover",
      email: "fan@example.com",
      message: "Need help",
    });
  });
});
