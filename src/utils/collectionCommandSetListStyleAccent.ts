const normalizeStyleLabel = (tag: string): string => tag.trim().toLowerCase();

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const promptMentionsStyleAsAccent = (
  prompt: string,
  style: string,
): boolean => {
  const normalized = normalizeStyleLabel(style);
  const escaped = escapeRegExp(normalized);

  const accentPatterns = [
    new RegExp(
      `(?:sprinkle|touch|hint|bit|dash|splash)\\s+of\\s+(?:some\\s+)?${escaped}\\b`,
      "i",
    ),
    new RegExp(
      `\\bwith\\s+a\\s+(?:sprinkle|touch|hint|bit)\\s+of\\s+${escaped}\\b`,
      "i",
    ),
    new RegExp(`\\bmaybe\\s+some\\s+${escaped}\\b`, "i"),
    new RegExp(`\\ba\\s+little\\s+${escaped}\\b`, "i"),
    new RegExp(`\\boccasional\\s+${escaped}\\b`, "i"),
  ];

  return accentPatterns.some((pattern) => pattern.test(prompt));
};

export const extractAccentStylesFromPrompt = (
  prompt: string,
  collectionStyleTags: readonly string[],
): string[] => {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return [];
  }

  const accents: string[] = [];

  for (const style of collectionStyleTags) {
    if (promptMentionsStyleAsAccent(trimmed, style)) {
      accents.push(style);
    }
  }

  return accents;
};

export const resolveSetListPrimaryStyles = ({
  includeStyles,
  accentStyles,
}: {
  includeStyles: readonly string[];
  accentStyles: readonly string[];
}): string[] => {
  if (accentStyles.length === 0) {
    return [...includeStyles];
  }

  const accentKeys = new Set(
    accentStyles.map((style) => normalizeStyleLabel(style)),
  );
  const primary = includeStyles.filter(
    (style) => !accentKeys.has(normalizeStyleLabel(style)),
  );

  return primary.length > 0 ? primary : [...includeStyles];
};
