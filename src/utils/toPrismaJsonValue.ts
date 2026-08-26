import type { JsonValue } from "src/lib/db";

export const toPrismaJsonValue = (value: unknown): JsonValue =>
  JSON.parse(JSON.stringify(value)) as JsonValue;
