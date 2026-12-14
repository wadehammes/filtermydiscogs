import DOMPurify, { type Config } from "isomorphic-dompurify";

export const JSON_LD_STRING_SANITIZE_OPTIONS: Config = {
  ALLOWED_ATTR: [],
  ALLOWED_TAGS: [],
};

const decodeJsonLdSanitizedAngleEntities = (value: string): string =>
  value.replaceAll("&lt;", "<").replaceAll("&gt;", ">");

export const sanitizeJsonLdString = (value: string): string =>
  decodeJsonLdSanitizedAngleEntities(
    DOMPurify.sanitize(value, JSON_LD_STRING_SANITIZE_OPTIONS),
  );
