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
