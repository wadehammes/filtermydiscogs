import "server-only";

import { gateway } from "@ai-sdk/gateway";
import { generateText, Output } from "ai";
import {
  COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV,
} from "src/constants/collectionCommand.constants";
import type { CollectionCommandGatewayOperation } from "src/constants/collectionCommandGatewayOperation.constants";
import {
  buildCollectionCommandGatewaySafetyIdentifier,
  type CollectionCommandGatewayUsageSnapshot,
  recordCollectionCommandGatewayTelemetry,
} from "src/lib/collection-command-gateway-telemetry.server";
import type { z } from "zod";

const GATEWAY_OPERATION_TAG: Record<CollectionCommandGatewayOperation, string> =
  {
    "mode-classify": "collection-ask:mode-classify",
    "filter-interpret": "collection-ask:filter",
    "set-list": "collection-ask:set-list",
  };

const TELEMETRY_FUNCTION_ID: Record<CollectionCommandGatewayOperation, string> =
  {
    "mode-classify": "collection-command-mode-classify",
    "filter-interpret": "collection-command-filter-interpret",
    "set-list": "collection-command-set-list",
  };

export const parseCollectionCommandModelFallbackList = (
  configuredFallbacks: string | undefined,
): readonly string[] => {
  if (!configuredFallbacks?.trim()) {
    return [];
  }

  return configuredFallbacks
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
};

const resolveCollectionCommandModelFallbacks = (
  operation: CollectionCommandGatewayOperation,
): readonly string[] => {
  if (operation === "set-list") {
    return parseCollectionCommandModelFallbackList(
      process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV],
    );
  }

  return parseCollectionCommandModelFallbackList(
    process.env[COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV],
  );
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
  const gatewayReporting: {
    tags: string[];
    user?: string;
    safetyIdentifier?: string;
    models?: string[];
  } = {
    tags: ["feature:collection-ask", GATEWAY_OPERATION_TAG[operation]],
  };

  const trimmedUserId = reportingUserId?.trim();
  if (trimmedUserId) {
    gatewayReporting.user = trimmedUserId;
    gatewayReporting.safetyIdentifier =
      buildCollectionCommandGatewaySafetyIdentifier(trimmedUserId);
  }

  const fallbacks = resolveCollectionCommandModelFallbacks(operation);
  if (fallbacks.length > 0) {
    gatewayReporting.models = [...fallbacks];
  }

  return {
    model: gateway(modelId),
    providerOptions: { gateway: gatewayReporting },
    telemetry: {
      isEnabled: true,
      functionId: TELEMETRY_FUNCTION_ID[operation],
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

    const usage: CollectionCommandGatewayUsageSnapshot = {
      ...(result.usage?.inputTokens != null
        ? { inputTokens: result.usage.inputTokens }
        : {}),
      ...(result.usage?.outputTokens != null
        ? { outputTokens: result.usage.outputTokens }
        : {}),
      ...(result.usage?.totalTokens != null
        ? { totalTokens: result.usage.totalTokens }
        : {}),
    };

    recordCollectionCommandGatewayTelemetry({
      operation,
      modelId,
      durationMs: Date.now() - startedAt,
      usage,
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
