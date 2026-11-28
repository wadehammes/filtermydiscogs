export const COLLECTION_COMMAND_SET_LIST_ROLES = [
  "open",
  "ramp",
  "peak",
  "pivot",
  "close",
] as const;

export type CollectionCommandSetListRole =
  (typeof COLLECTION_COMMAND_SET_LIST_ROLES)[number];

const COLLECTION_COMMAND_SET_LIST_ROLE_LABEL: Record<
  CollectionCommandSetListRole,
  string
> = {
  open: "Open",
  ramp: "Ramp",
  peak: "Peak",
  pivot: "Pivot",
  close: "Close",
};

const COLLECTION_COMMAND_SET_LIST_ROLE_ALIASES: Record<
  string,
  CollectionCommandSetListRole
> = {
  opener: "open",
  opening: "open",
  open: "open",
  intro: "open",
  warmup: "open",
  "warm-up": "open",
  "warm up": "open",
  build: "ramp",
  "build-up": "ramp",
  buildup: "ramp",
  rise: "ramp",
  rising: "ramp",
  groove: "ramp",
  ramp: "ramp",
  peak: "peak",
  high: "peak",
  highlight: "peak",
  bridge: "pivot",
  break: "pivot",
  reset: "pivot",
  shift: "pivot",
  transition: "pivot",
  pivot: "pivot",
  closer: "close",
  "close-out": "close",
  closeout: "close",
  "wind-down": "close",
  "wind down": "close",
  winddown: "close",
  finale: "close",
  outro: "close",
  close: "close",
};

export const normalizeCollectionCommandSetListRole = (role: string): string =>
  role.trim().toLowerCase().replace(/\s+/g, " ");

export const coerceCollectionCommandSetListRole = (
  role: string,
): CollectionCommandSetListRole | string => {
  const normalized = normalizeCollectionCommandSetListRole(role);
  if (!normalized) {
    return "ramp";
  }

  if (isCollectionCommandSetListRole(normalized)) {
    return normalized;
  }

  const directAlias = COLLECTION_COMMAND_SET_LIST_ROLE_ALIASES[normalized];
  if (directAlias) {
    return directAlias;
  }

  const aliasEntries = Object.entries(
    COLLECTION_COMMAND_SET_LIST_ROLE_ALIASES,
  ).sort((left, right) => right[0].length - left[0].length);
  for (const [alias, canonical] of aliasEntries) {
    const pattern = new RegExp(
      `\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
    );
    if (pattern.test(normalized)) {
      return canonical;
    }
  }

  const firstToken = normalized.split(/[\s,/–-]+/)[0] ?? normalized;
  const tokenAlias = COLLECTION_COMMAND_SET_LIST_ROLE_ALIASES[firstToken];
  if (tokenAlias) {
    return tokenAlias;
  }

  for (const canonical of COLLECTION_COMMAND_SET_LIST_ROLES) {
    if (normalized.includes(canonical)) {
      return canonical;
    }
  }

  return firstToken;
};

export const formatCollectionCommandSetListRoleLabel = (
  role: string,
): string => {
  const coerced = coerceCollectionCommandSetListRole(role);
  if (isCollectionCommandSetListRole(coerced)) {
    return COLLECTION_COMMAND_SET_LIST_ROLE_LABEL[coerced];
  }

  const normalized = normalizeCollectionCommandSetListRole(String(coerced));
  if (!normalized) {
    return "Pick";
  }

  return normalized.replace(/\b\w/g, (char) => char.toUpperCase());
};

export const isCollectionCommandSetListRole = (
  role: string,
): role is CollectionCommandSetListRole =>
  (COLLECTION_COMMAND_SET_LIST_ROLES as readonly string[]).includes(
    normalizeCollectionCommandSetListRole(role),
  );
