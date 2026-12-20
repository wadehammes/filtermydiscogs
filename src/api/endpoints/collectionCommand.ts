import { ApiFetchError, parseRetryAfterMs } from "src/api/apiFetchError";
import {
  messageFromFailedApiResponse,
  parseSuccessResponse,
} from "src/api/endpoints/http";
import type { CollectionCommandIntent } from "src/lib/validation/collectionCommand.schemas";
import type {
  CollectionCommandSetListCandidate,
  CollectionCommandSetListRecommendation,
} from "src/lib/validation/collectionCommandSetList.schemas";
import type { SupportProjectToastApiFields } from "src/types/supportProjectToastApi.types";
import { definedProps } from "src/utils/definedProps";

export type InterpretCollectionCommandResponse =
  | ({
      mode: "filter";
      intent: CollectionCommandIntent;
    } & SupportProjectToastApiFields)
  | ({
      mode: "setList";
      setList: CollectionCommandSetListRecommendation;
    } & SupportProjectToastApiFields);

export const interpretCollectionCommand = async ({
  prompt,
  candidates,
  collectionStyleTags,
  collectionFormatTags,
}: {
  prompt: string;
  candidates?: readonly CollectionCommandSetListCandidate[];
  collectionStyleTags?: readonly string[];
  collectionFormatTags?: readonly string[];
}): Promise<InterpretCollectionCommandResponse> => {
  const response = await fetch("/api/collection/interpret-prompt", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(
      definedProps({
        prompt,
        candidates:
          candidates && candidates.length > 0 ? [...candidates] : undefined,
        collectionStyleTags:
          collectionStyleTags && collectionStyleTags.length > 0
            ? [...collectionStyleTags]
            : undefined,
        collectionFormatTags:
          collectionFormatTags && collectionFormatTags.length > 0
            ? [...collectionFormatTags]
            : undefined,
      }),
    ),
  });

  if (!response.ok) {
    throw new ApiFetchError(
      response.status,
      await messageFromFailedApiResponse(response),
      parseRetryAfterMs(response),
    );
  }

  return parseSuccessResponse(response);
};
