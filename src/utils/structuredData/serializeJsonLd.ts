import { sanitizeJsonLdString } from "src/utils/structuredData/jsonLdDomPurify";

export const sanitizeJsonLdValue = (value: unknown): unknown => {
  if (typeof value === "string") {
    return sanitizeJsonLdString(value);
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeJsonLdValue);
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        sanitizeJsonLdValue(entry),
      ]),
    );
  }

  return value;
};

export const serializeJsonLd = (data: Record<string, unknown>): string =>
  JSON.stringify(sanitizeJsonLdValue(data) as Record<string, unknown>);
