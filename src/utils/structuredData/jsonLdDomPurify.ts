import { createRequire } from "node:module";
import createDOMPurify, { type Config } from "dompurify";

export const JSON_LD_STRING_SANITIZE_OPTIONS: Config = {
  ALLOWED_ATTR: [],
  ALLOWED_TAGS: [],
};

type DomPurifyInstance = ReturnType<typeof createDOMPurify>;

let serverDomPurify: DomPurifyInstance | undefined;

const getDomPurify = (): DomPurifyInstance => {
  if (typeof window !== "undefined") {
    return createDOMPurify(window);
  }

  if (!serverDomPurify) {
    const require = createRequire(import.meta.url);
    const { JSDOM } = require("jsdom") as typeof import("jsdom");
    const { window: jsdomWindow } = new JSDOM("");
    serverDomPurify = createDOMPurify(
      jsdomWindow as Parameters<typeof createDOMPurify>[0],
    );
  }

  return serverDomPurify;
};

const decodeJsonLdSanitizedAngleEntities = (value: string): string =>
  value.replaceAll("&lt;", "<").replaceAll("&gt;", ">");

export const sanitizeJsonLdString = (value: string): string =>
  decodeJsonLdSanitizedAngleEntities(
    getDomPurify().sanitize(value, JSON_LD_STRING_SANITIZE_OPTIONS),
  );
