import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import { candidateStyleAndGenreTags } from "src/utils/collectionCommandSetListCatalogVocabulary";
import type { CollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import { styleMatchesCollectionTag } from "src/utils/collectionCommandSetListStyleMatch";

export type CollectionCommandSetListPickArcRow = {
  releaseId: number;
  position: number;
  role: string;
  rationale: string;
};

const candidateMatchesStyleList = (
  candidate: CollectionCommandSetListCandidate | undefined,
  styles: readonly string[],
): boolean => {
  if (!candidate || styles.length === 0) {
    return false;
  }

  const tags = candidateStyleAndGenreTags(candidate);
  return tags.some((tag) => styleMatchesCollectionTag(tag, styles));
};

const rationaleTeasesAccentStyle = (
  rationale: string,
  accentStyles: readonly string[],
): boolean => {
  const lower = rationale.toLowerCase();
  return accentStyles.some((style) =>
    lower.includes(style.trim().toLowerCase()),
  );
};

export const coerceCollectionCommandSetListPickArc = ({
  picks,
  candidatesById,
  constraints,
}: {
  picks: CollectionCommandSetListPickArcRow[];
  candidatesById: Map<number, CollectionCommandSetListCandidate>;
  constraints?: CollectionCommandSetListStyleConstraints;
}): CollectionCommandSetListPickArcRow[] => {
  const accentStyles = constraints?.accentStyles ?? [];
  if (accentStyles.length === 0) {
    return picks;
  }

  const primaryStyles = constraints?.primaryStyles ?? [];

  return picks.map((pick, index) => {
    const candidate = candidatesById.get(pick.releaseId);
    const nextPick = picks[index + 1];
    const nextCandidate = nextPick
      ? candidatesById.get(nextPick.releaseId)
      : undefined;

    let { role, rationale } = pick;

    if (role === "ramp") {
      const pickIsAccent = candidateMatchesStyleList(candidate, accentStyles);
      const nextIsAccent = candidateMatchesStyleList(
        nextCandidate,
        accentStyles,
      );

      if (pickIsAccent && nextCandidate && !nextIsAccent) {
        role = "pivot";
      }

      if (
        nextCandidate &&
        !nextIsAccent &&
        rationaleTeasesAccentStyle(rationale, accentStyles) &&
        !pickIsAccent &&
        candidateMatchesStyleList(candidate, primaryStyles)
      ) {
        role = "pivot";
        rationale = rationale
          .replace(
            /\b(?:ramp(?:ing)?|build(?:ing)?)\s+(?:up\s+)?(?:to|toward|into)\s+[^.!?]+/gi,
            "",
          )
          .trim();
        if (rationale.length === 0) {
          const primary = primaryStyles[0]?.trim();
          rationale =
            primary && primary.length > 0
              ? `Stays ${primary}`
              : "Stays on the main brief";
        }
      }
    }

    if (role === pick.role && rationale === pick.rationale) {
      return pick;
    }

    return { ...pick, role, rationale };
  });
};
