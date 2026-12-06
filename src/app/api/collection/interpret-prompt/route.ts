import type { NextRequest } from "next/server";
import {
  createErrorResponse,
  getVerifiedUserFromRequestWithRateLimit,
} from "src/lib/api-helpers";
import { interpretCollectionCommand } from "src/lib/collection-command-interpret.server";
import { privateRouteJson } from "src/lib/private-route-response";
import { collectionCommandPromptBodySchema } from "src/lib/validation/collectionCommand.schemas";
import { parseRequestBody } from "src/lib/validation/parseRequestBody";

export async function POST(request: NextRequest) {
  try {
    const verified = await getVerifiedUserFromRequestWithRateLimit(
      request,
      true,
    );
    if ("error" in verified) {
      return verified.error;
    }

    const parsedBody = await parseRequestBody(
      request,
      collectionCommandPromptBodySchema,
    );
    if ("error" in parsedBody) {
      return privateRouteJson({ error: parsedBody.error }, { status: 400 });
    }

    const result = await interpretCollectionCommand({
      prompt: parsedBody.data.prompt,
      reportingUserId: String(verified.user.userId),
      ...(parsedBody.data.candidates
        ? { candidates: parsedBody.data.candidates }
        : {}),
      ...(parsedBody.data.collectionStyleTags
        ? { collectionStyleTags: parsedBody.data.collectionStyleTags }
        : {}),
      ...(parsedBody.data.collectionFormatTags
        ? { collectionFormatTags: parsedBody.data.collectionFormatTags }
        : {}),
    });

    if ("error" in result) {
      if (result.error === "not_configured") {
        return privateRouteJson(
          { error: "Collection command AI is not configured" },
          { status: 503 },
        );
      }

      if (result.error === "set_list_requires_catalog") {
        return privateRouteJson(
          { error: "Set recommendations need your collection loaded" },
          { status: 400 },
        );
      }

      return privateRouteJson(
        { error: "Could not interpret that command" },
        { status: 502 },
      );
    }

    if (result.mode === "setList") {
      return privateRouteJson({ mode: "setList", setList: result.setList });
    }

    return privateRouteJson({ mode: "filter", intent: result.intent });
  } catch (error) {
    return createErrorResponse(error, {
      route: "/api/collection/interpret-prompt",
    });
  }
}
