const escapeLtForJsonLdScript = (json: string): string =>
  json.replaceAll("<", "\\u003c");

export const serializeJsonLd = (data: Record<string, unknown>): string =>
  escapeLtForJsonLdScript(JSON.stringify(data));
