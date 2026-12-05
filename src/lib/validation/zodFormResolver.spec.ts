import { describe, expect, it } from "@jest/globals";
import type { FieldValues, ResolverOptions } from "react-hook-form";
import { zodFormResolver } from "src/lib/validation/zodFormResolver";
import { z } from "zod";

const resolverOptions = <
  TFieldValues extends FieldValues,
>(): ResolverOptions<TFieldValues> => ({
  criteriaMode: "firstError",
  fields: {},
  shouldUseNativeValidation: false,
});

describe("zodFormResolver", () => {
  it("returns parsed values when the schema passes", async () => {
    const schema = z.object({
      title: z.string().min(1),
    });
    const resolver = zodFormResolver(schema);

    await expect(
      resolver(
        { title: "Gig crate" },
        undefined,
        resolverOptions<z.infer<typeof schema>>(),
      ),
    ).resolves.toEqual({
      values: { title: "Gig crate" },
      errors: {},
    });
  });

  it("maps Zod issues to react-hook-form field errors", async () => {
    const schema = z.object({
      title: z.string().min(1, "Title is required"),
    });
    const resolver = zodFormResolver(schema);

    await expect(
      resolver(
        { title: "" },
        undefined,
        resolverOptions<z.infer<typeof schema>>(),
      ),
    ).resolves.toEqual({
      values: {},
      errors: {
        title: {
          message: "Title is required",
          type: "too_small",
        },
      },
    });
  });

  it("keeps only the first issue per dotted field path", async () => {
    const schema = z.object({
      nested: z.object({
        count: z.number().min(1).max(5),
      }),
    });
    const resolver = zodFormResolver(schema);

    const result = await resolver(
      { nested: { count: 0 } },
      undefined,
      resolverOptions<z.infer<typeof schema>>(),
    );

    expect(result.errors).toEqual({
      "nested.count": expect.objectContaining({
        type: expect.any(String),
        message: expect.any(String),
      }),
    });
    expect(Object.keys(result.errors ?? {})).toHaveLength(1);
  });
});
