import createDOMPurify, { type Config } from "dompurify";

export const JSON_LD_STRING_SANITIZE_OPTIONS: Config = {
  ALLOWED_ATTR: [],
  ALLOWED_TAGS: [],
};

const decodeJsonLdSanitizedAngleEntities = (value: string): string =>
  value.replaceAll("&lt;", "<").replaceAll("&gt;", ">");

let serverDomPurify: ReturnType<typeof createDOMPurify> | undefined;

const createServerDomPurify = (): ReturnType<typeof createDOMPurify> => {
  const { parseHTML } = require("linkedom") as typeof import("linkedom");
  const { window: linkedomWindow } = parseHTML(
    "<!DOCTYPE html><html><body></body></html>",
  );
  return createDOMPurify(
    linkedomWindow as unknown as Window & typeof globalThis,
  );
};

const getDomPurify = (): ReturnType<typeof createDOMPurify> => {
  if (typeof window !== "undefined" && window.document) {
    return createDOMPurify(window);
  }

  if (!serverDomPurify) {
    serverDomPurify = createServerDomPurify();
  }

  return serverDomPurify;
};

export const sanitizeJsonLdString = (value: string): string =>
  decodeJsonLdSanitizedAngleEntities(
    getDomPurify().sanitize(value, JSON_LD_STRING_SANITIZE_OPTIONS),
  );
