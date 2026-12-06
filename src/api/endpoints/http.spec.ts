import { describe, expect, it } from "@jest/globals";
import { messageFromFailedApiResponse, parseSuccessResponse } from "./http";

describe("messageFromFailedApiResponse", () => {
  it("returns the error field when present", async () => {
    const response = new Response(JSON.stringify({ error: "Not allowed" }), {
      status: 403,
    });

    await expect(messageFromFailedApiResponse(response)).resolves.toBe(
      "Not allowed",
    );
  });

  it("falls back to details then status line", async () => {
    const response = new Response(
      JSON.stringify({ details: "Stale session" }),
      {
        status: 401,
      },
    );

    await expect(messageFromFailedApiResponse(response)).resolves.toBe(
      "Stale session",
    );
  });
});

describe("parseSuccessResponse", () => {
  it("returns success true for an empty body", async () => {
    const response = new Response("", { status: 200 });

    await expect(
      parseSuccessResponse<{ success: boolean }>(response),
    ).resolves.toEqual({ success: true });
  });

  it("parses JSON when the body is non-empty", async () => {
    const response = new Response(JSON.stringify({ id: "row-1" }), {
      status: 200,
    });

    await expect(
      parseSuccessResponse<{ id: string }>(response),
    ).resolves.toEqual({ id: "row-1" });
  });
});
