export const SCHEMA_ORG_CONTEXT = "https://schema.org";

export const buildSchemaOrgGraph = (
  nodes: readonly Record<string, unknown>[],
): Record<string, unknown> => ({
  "@context": SCHEMA_ORG_CONTEXT,
  "@graph": [...nodes],
});
