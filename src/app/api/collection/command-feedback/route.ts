import type { NextRequest } from "next/server";
import {
  createErrorResponse,
  getVerifiedUserFromRequestWithRateLimit,
} from "src/lib/api-helpers";
import { createCollectionCommandFeedback } from "src/lib/createCollectionCommandFeedback.server";
import { privateRouteJson } from "src/lib/private-route-response";
import {
  collectionCommandFeedbackBodySchema,
  parseCollectionCommandFeedbackOutputSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import { parseRequestBody } from "src/lib/validation/parseRequestBody";

export const POST = async (request: NextRequest) => {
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
      collectionCommandFeedbackBodySchema,
      { invalidJsonMessage: "Invalid JSON body" },
    );
    if ("error" in parsedBody) {
      return privateRouteJson({ error: parsedBody.error }, { status: 400 });
    }

    const outputSnapshot = parseCollectionCommandFeedbackOutputSnapshot(
      parsedBody.data,
    );

    const row = await createCollectionCommandFeedback({
      discogsUserId: verified.user.userId,
      body: parsedBody.data,
      outputSnapshot,
    });

    return privateRouteJson({ id: row.id });
  } catch (error) {
    return createErrorResponse(error);
  }
};
