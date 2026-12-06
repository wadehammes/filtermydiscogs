import { createHash } from "node:crypto";
import { describe, expect, it } from "@jest/globals";

jest.mock("@sentry/nextjs", () => ({
  getActiveSpan: jest.fn(() => ({
    setAttribute: jest.fn(),
  })),
}));

describe("collection-command-gateway-telemetry.server", () => {
  it("when building safety identifier, returns sha256 hex digest", async () => {
    const { buildCollectionCommandGatewaySafetyIdentifier } = await import(
      "src/lib/collection-command-gateway-telemetry.server"
    );

    const expected = createHash("sha256").update("42", "utf8").digest("hex");

    expect(buildCollectionCommandGatewaySafetyIdentifier("42")).toBe(expected);
    expect(buildCollectionCommandGatewaySafetyIdentifier("42")).toHaveLength(
      64,
    );
  });

  it("when gateway succeeds, sets span attributes for tokens and duration", async () => {
    const Sentry = await import("@sentry/nextjs");
    const mockSpan = { setAttribute: jest.fn() };
    jest
      .mocked(Sentry.getActiveSpan)
      .mockReturnValue(
        mockSpan as unknown as ReturnType<typeof Sentry.getActiveSpan>,
      );

    const { recordCollectionCommandGatewayTelemetry } = await import(
      "src/lib/collection-command-gateway-telemetry.server"
    );

    recordCollectionCommandGatewayTelemetry({
      operation: "filter-interpret",
      modelId: "openai/gpt-4o-mini",
      durationMs: 120,
      usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 },
    });

    expect(mockSpan.setAttribute).toHaveBeenCalledWith(
      "collection_command.gateway.operation",
      "filter-interpret",
    );
    expect(mockSpan.setAttribute).toHaveBeenCalledWith(
      "collection_command.gateway.duration_ms",
      120,
    );
    expect(mockSpan.setAttribute).toHaveBeenCalledWith(
      "collection_command.gateway.total_tokens",
      30,
    );
  });

  it("when mode classify falls back, sets classify_fallback span attributes", async () => {
    const Sentry = await import("@sentry/nextjs");
    const mockSpan = { setAttribute: jest.fn() };
    jest
      .mocked(Sentry.getActiveSpan)
      .mockReturnValue(
        mockSpan as unknown as ReturnType<typeof Sentry.getActiveSpan>,
      );

    const { recordCollectionCommandModeClassifyFallback } = await import(
      "src/lib/collection-command-gateway-telemetry.server"
    );

    recordCollectionCommandModeClassifyFallback({ reason: "empty_output" });

    expect(mockSpan.setAttribute).toHaveBeenCalledWith(
      "collection_command.mode.classify_fallback",
      true,
    );
    expect(mockSpan.setAttribute).toHaveBeenCalledWith(
      "collection_command.mode.classify_fallback_reason",
      "empty_output",
    );
  });
});
