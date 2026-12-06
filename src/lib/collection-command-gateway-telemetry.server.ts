import "server-only";

import { createHash } from "node:crypto";
import * as Sentry from "@sentry/nextjs";
import { COLLECTION_COMMAND_GATEWAY_DEBUG_ENV } from "src/constants/collectionCommand.constants";
import type { CollectionCommandGatewayOperation } from "src/constants/collectionCommandGatewayOperation.constants";

const GATEWAY_SAFETY_IDENTIFIER_HEX_LENGTH = 64;

export type CollectionCommandGatewayUsageSnapshot = {
  inputTokens?: number | undefined;
  outputTokens?: number | undefined;
  totalTokens?: number | undefined;
};

export const buildCollectionCommandGatewaySafetyIdentifier = (
  reportingUserId: string,
): string =>
  createHash("sha256")
    .update(reportingUserId, "utf8")
    .digest("hex")
    .slice(0, GATEWAY_SAFETY_IDENTIFIER_HEX_LENGTH);

const isGatewayDebugLoggingEnabled = (): boolean =>
  process.env[COLLECTION_COMMAND_GATEWAY_DEBUG_ENV] === "1" ||
  process.env.NODE_ENV === "development";

export const recordCollectionCommandGatewayTelemetry = ({
  operation,
  modelId,
  durationMs,
  usage,
  failed,
}: {
  operation: CollectionCommandGatewayOperation;
  modelId: string;
  durationMs: number;
  usage?: CollectionCommandGatewayUsageSnapshot;
  failed?: boolean;
}): void => {
  const span = Sentry.getActiveSpan();
  if (span) {
    span.setAttribute("collection_command.gateway.operation", operation);
    span.setAttribute("collection_command.gateway.model_id", modelId);
    span.setAttribute("collection_command.gateway.duration_ms", durationMs);
    if (usage?.inputTokens != null) {
      span.setAttribute(
        "collection_command.gateway.input_tokens",
        usage.inputTokens,
      );
    }
    if (usage?.outputTokens != null) {
      span.setAttribute(
        "collection_command.gateway.output_tokens",
        usage.outputTokens,
      );
    }
    if (usage?.totalTokens != null) {
      span.setAttribute(
        "collection_command.gateway.total_tokens",
        usage.totalTokens,
      );
    }
    if (failed) {
      span.setAttribute("collection_command.gateway.failed", true);
    }
  }

  if (!isGatewayDebugLoggingEnabled()) {
    return;
  }

  console.info(
    "[collection-command-gateway]",
    JSON.stringify({
      type: failed ? "gateway_failure" : "gateway_success",
      operation,
      modelId,
      durationMs,
      ...(usage?.inputTokens != null ? { inputTokens: usage.inputTokens } : {}),
      ...(usage?.outputTokens != null
        ? { outputTokens: usage.outputTokens }
        : {}),
      ...(usage?.totalTokens != null ? { totalTokens: usage.totalTokens } : {}),
    }),
  );
};

export const recordCollectionCommandModeClassifyFallback = ({
  reason,
}: {
  reason: "empty_output" | "parse_failed" | "gateway_error";
}): void => {
  const span = Sentry.getActiveSpan();
  if (span) {
    span.setAttribute("collection_command.mode.classify_fallback", true);
    span.setAttribute(
      "collection_command.mode.classify_fallback_reason",
      reason,
    );
  }

  if (!isGatewayDebugLoggingEnabled()) {
    return;
  }

  console.info(
    "[collection-command-mode]",
    JSON.stringify({ type: "classify_fallback", reason }),
  );
};
