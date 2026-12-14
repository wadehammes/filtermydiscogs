import { stripJsonLdMarkup } from "src/utils/structuredData/stripJsonLdMarkup";

const decodeJsonLdSanitizedEntities = (value: string): string =>
  value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");

export const sanitizeJsonLdString = (value: string): string =>
  decodeJsonLdSanitizedEntities(stripJsonLdMarkup(value));
