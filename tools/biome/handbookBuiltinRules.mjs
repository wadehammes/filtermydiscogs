export const HANDBOOK_BIOME_BUILTIN_RULES = [
  {
    title: "lint/correctness/useHookAtTopLevel",
    handbook: "docs/handbook/conventions.md#react--jsx",
  },
  {
    title: "lint/correctness/noNestedComponentDefinitions",
    handbook: "docs/handbook/conventions.md#react--jsx",
  },
  {
    title: "lint/correctness/noReactPropAssignments",
    handbook: "docs/handbook/conventions.md#react--jsx",
  },
  {
    title: "lint/style/useReactFunctionComponents",
    handbook: "docs/handbook/conventions.md#react--jsx",
  },
  {
    title: "lint/nursery/noTanstackQueryRestDestructuring",
    handbook: "docs/handbook/conventions.md#react-query",
  },
  {
    title: "lint/nursery/useTanstackQueryStableQueryClient",
    handbook: "docs/handbook/conventions.md#react-query",
  },
  {
    title: "lint/nursery/noTanstackQueryVoidQueryFn",
    handbook: "docs/handbook/conventions.md#react-query",
  },
  {
    title: "lint/nursery/noMisusedPromises",
    handbook: "docs/handbook/conventions.md#typescript",
  },
  {
    title: "lint/a11y/noStaticElementInteractions",
    handbook:
      "docs/handbook/components-features.md#feature-example-releasestable",
  },
  {
    title: "lint/a11y/useSemanticElements",
    handbook: "docs/handbook/conventions.md#accessibility",
  },
  {
    title: "lint/a11y/useFocusableInteractive",
    handbook: "docs/handbook/conventions.md#accessibility",
  },
  {
    title: "lint/style/useConsistentTypeDefinitions",
    handbook: "docs/handbook/conventions.md#typescript",
    designSystemOnly: true,
  },
  {
    title: "lint/style/noInlineStyles",
    handbook: "docs/handbook/conventions.md#css-and-styling",
    designSystemOnly: true,
  },
  {
    title: "lint/suspicious/noLeakedRender",
    handbook: "docs/handbook/conventions.md#react--jsx",
  },
  {
    title: "lint/style/useTemplate",
    handbook: "docs/handbook/conventions.md#react--jsx",
  },
];

export const HANDBOOK_BIOME_ALWAYS_HOOK_RULES = new Set([
  "plugin",
  "lint/style/noEnum",
  "lint/style/noRestrictedImports",
  "lint/performance/noBarrelFile",
  "lint/performance/noReExportAll",
]);

export const isHandbookBiomeHookRule = (title) =>
  HANDBOOK_BIOME_ALWAYS_HOOK_RULES.has(title) ||
  HANDBOOK_BIOME_BUILTIN_RULES.some((rule) => rule.title === title);
