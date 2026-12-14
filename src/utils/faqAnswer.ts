export const faqEntryQuestionId = (entryId: string): string =>
  `faq-${entryId}-question`;

export const faqEntryHref = (entryId: string): string =>
  `/faq#${faqEntryQuestionId(entryId)}`;

export const parseFaqEntryIdFromQuestionHash = (
  hashOrHref: string,
): string | null => {
  const hashIndex = hashOrHref.indexOf("#");
  let hash: string;
  if (hashIndex >= 0) {
    hash = hashOrHref.slice(hashIndex);
  } else if (hashOrHref.startsWith("#")) {
    hash = hashOrHref;
  } else {
    hash = `#${hashOrHref}`;
  }
  const match = hash.match(/^#faq-(.+)-question$/);
  return match?.[1] ?? null;
};
