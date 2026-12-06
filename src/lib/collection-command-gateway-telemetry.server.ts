import "server-only";

import { createHash } from "node:crypto";
import * as Sentry from "@sentry/nextjs";
import {
  COLLECTION_COMMAND_GATEWAY_DEBUG_ENV,
  type CollectionCommandGatewayOperation,
} from "src/constants/collectionCommand.constants";
import { isCollectionCommandEnvDebugEnabled } from "src/lib/collection-command-env-debug.server";

export type CollectionCommandGatewayUsageSnapshot = {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
};

export const buildCollectionCommandGatewaySafetyIdentifier = (
  reportingUserId: string,
): string => createHash("sha256").update(reportingUserId, "utf8").digest("hex");

const logCollectionCommandGatewayDebug = (
  channel: string,
  payload: Record<string, unknown>,
): void => {
  if (
    !isCollectionCommandEnvDebugEnabled(COLLECTION_COMMAND_GATEWAY_DEBUG_ENV)
  ) {
    return;
  }

  console.info(channel, JSON.stringify(payload));
};

const applyGatewayUsageSpanAttributes = (
  span: NonNullable<ReturnType<typeof Sentry.getActiveSpan>>,
  usage: CollectionCommandGatewayUsageSnapshot | undefined,
): void => {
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
};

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
    applyGatewayUsageSpanAttributes(span, usage);
    if (failed) {
      span.setAttribute("collection_command.gateway.failed", true);
    }
  }

  logCollectionCommandGatewayDebug("[collection-command-gateway]", {
    type: failed ? "gateway_failure" : "gateway_success",
    operation,
    modelId,
    durationMs,
    ...(usage ?? {}),
  });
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

  logCollectionCommandGatewayDebug("[collection-command-mode]", {
    type: "classify_fallback",
    reason,
  });
};
