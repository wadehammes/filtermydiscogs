export type SiteFaqAnswerPart =
  | { type: "text"; text: string }
  | { type: "link"; href: string; label: string };

export type SiteFaqSeeAlsoLink = {
  href: string;
  label: string;
};

export const faqEntryQuestionId = (entryId: string): string =>
  `faq-${entryId}-question`;

export const faqEntryHref = (entryId: string): string =>
  `/faq#${faqEntryQuestionId(entryId)}`;

export const faqSeeAlsoLink = (
  targetId: string,
  label: string,
): SiteFaqSeeAlsoLink => ({
  href: faqEntryHref(targetId),
  label,
});

export const faqAnswerPlainText = (
  parts: readonly SiteFaqAnswerPart[],
): string =>
  parts.map((part) => (part.type === "text" ? part.text : part.label)).join("");

export const faqEntryFullPlainText = ({
  answerParts,
  seeAlso,
}: {
  answerParts: readonly SiteFaqAnswerPart[];
  seeAlso?: readonly SiteFaqSeeAlsoLink[];
}): string => {
  const body = faqAnswerPlainText(answerParts);

  if (!seeAlso?.length) {
    return body;
  }

  const related = seeAlso.map((link) => link.label).join(", ");
  return `${body} Related: ${related}.`;
};
