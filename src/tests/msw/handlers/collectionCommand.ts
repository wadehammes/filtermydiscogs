import { HttpResponse, http } from "msw";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { buildE2eCollectionCommandSetListResponse } from "src/tests/msw/e2eCollectionCommandSetListData";
import { isCollectionCommandSetListPrompt } from "src/utils/collectionCommandSetListPrompt";

export const createDefaultCollectionCommandApiHandlers = () => [
  http.post("/api/collection/interpret-prompt", async ({ request }) => {
    const body = (await request.json()) as { prompt?: string };
    const prompt = body.prompt?.trim() ?? "";

    if (!prompt) {
      return HttpResponse.json(
        { error: "Prompt is required" },
        { status: 400 },
      );
    }

    if (isCollectionCommandSetListPrompt(prompt)) {
      return HttpResponse.json(buildE2eCollectionCommandSetListResponse());
    }

    return HttpResponse.json({
      mode: "filter",
      intent: collectionCommandIntentFactory.withStyles(["Electronic"], {
        searchQuery: prompt,
      }),
    });
  }),
];
