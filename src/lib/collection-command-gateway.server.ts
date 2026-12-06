import "server-only";

import { gateway } from "@ai-sdk/gateway";
import { generateText, Output } from "ai";
import type { CollectionCommandGatewayOperation } from "src/constants/collectionCommand.constants";
import {
  buildCollectionCommandGatewaySafetyIdentifier,
  type CollectionCommandGatewayUsageSnapshot,
  recordCollectionCommandGatewayTelemetry,
} from "src/lib/collection-command-gateway-telemetry.server";
import { resolveCollectionCommandGatewayModelFallbacks } from "src/lib/collection-command-model-id.server";
import type { z } from "zod";

const GATEWAY_OPERATION_CONFIG: Record<
  CollectionCommandGatewayOperation,
  { gatewayTag: string; telemetryFunctionId: string }
> = {
  "mode-classify": {
    gatewayTag: "collection-ask:mode-classify",
    telemetryFunctionId: "collection-command-mode-classify",
  },
  "filter-interpret": {
    gatewayTag: "collection-ask:filter",
    telemetryFunctionId: "collection-command-filter-interpret",
  },
  "set-list": {
    gatewayTag: "collection-ask:set-list",
    telemetryFunctionId: "collection-command-set-list",
  },
};

const snapshotGatewayUsage = (
  usage: Awaited<ReturnType<typeof generateText>>["usage"] | undefined,
): CollectionCommandGatewayUsageSnapshot | undefined => {
  if (!usage) {
    return undefined;
  }

  return {
    ...(usage.inputTokens != null ? { inputTokens: usage.inputTokens } : {}),
    ...(usage.outputTokens != null ? { outputTokens: usage.outputTokens } : {}),
    ...(usage.totalTokens != null ? { totalTokens: usage.totalTokens } : {}),
  };
};

export const buildCollectionCommandGatewayGenerateOptions = ({
  operation,
  modelId,
  reportingUserId,
}: {
  operation: CollectionCommandGatewayOperation;
  modelId: string;
  reportingUserId?: string | undefined;
}): {
  model: ReturnType<typeof gateway>;
  providerOptions: {
    gateway: {
      tags: string[];
      user?: string;
      safetyIdentifier?: string;
      models?: string[];
    };
  };
  telemetry: { isEnabled: boolean; functionId: string };
} => {
  const { gatewayTag, telemetryFunctionId } =
    GATEWAY_OPERATION_CONFIG[operation];
  const tags = ["feature:collection-ask", gatewayTag];
  const trimmedUserId = reportingUserId?.trim();
  const fallbacks = resolveCollectionCommandGatewayModelFallbacks(operation);
  const providerGateway: {
    tags: string[];
    user?: string;
    safetyIdentifier?: string;
    models?: string[];
  } = {
    tags,
    ...(trimmedUserId
      ? {
          user: trimmedUserId,
          safetyIdentifier:
            buildCollectionCommandGatewaySafetyIdentifier(trimmedUserId),
        }
      : {}),
    ...(fallbacks.length > 0 ? { models: [...fallbacks] } : {}),
  };

  return {
    model: gateway(modelId),
    providerOptions: { gateway: providerGateway },
    telemetry: {
      isEnabled: true,
      functionId: telemetryFunctionId,
    },
  };
};

export const generateCollectionCommandStructuredOutput = async <
  TSchema extends z.ZodTypeAny,
>({
  operation,
  modelId,
  reportingUserId,
  system,
  prompt,
  schema,
}: {
  operation: CollectionCommandGatewayOperation;
  modelId: string;
  reportingUserId?: string | undefined;
  system: string;
  prompt: string;
  schema: TSchema;
}): Promise<{ output: z.infer<TSchema> | undefined }> => {
  const gatewayOptions = buildCollectionCommandGatewayGenerateOptions({
    operation,
    modelId,
    ...(reportingUserId ? { reportingUserId } : {}),
  });

  const startedAt = Date.now();

  try {
    const result = await generateText({
      ...gatewayOptions,
      system,
      prompt,
      output: Output.object({
        schema,
      }),
    });

    const usage = snapshotGatewayUsage(result.usage);
    recordCollectionCommandGatewayTelemetry({
      operation,
      modelId,
      durationMs: Date.now() - startedAt,
      ...(usage ? { usage } : {}),
    });

    return { output: result.output as z.infer<TSchema> | undefined };
  } catch (error) {
    recordCollectionCommandGatewayTelemetry({
      operation,
      modelId,
      durationMs: Date.now() - startedAt,
      failed: true,
    });
    throw error;
  }
};
