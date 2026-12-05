import { HttpResponse, http } from "msw";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";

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

    return HttpResponse.json({
      mode: "filter",
      intent: collectionCommandIntentFactory.withStyles(["Electronic"], {
        searchQuery: prompt,
      }),
    });
  }),
];
