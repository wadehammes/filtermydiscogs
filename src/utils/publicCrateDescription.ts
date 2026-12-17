import { PUBLIC_CRATE_SHARE_META_MAX_LENGTH } from "src/constants/publicCrate.constants";

const truncateWithEllipsis = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) {
    return text;
  }

  if (maxLength <= 1) {
    return "…";
  }

  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
};

export const resolvePublicCrateShareMetaDescription = (
  baseDescription: string,
  facetPhrase: string | null | undefined,
  maxLength: number = PUBLIC_CRATE_SHARE_META_MAX_LENGTH,
): string => {
  const trimmedFacet = facetPhrase?.trim() ?? "";

  if (!trimmedFacet) {
    return truncateWithEllipsis(baseDescription, maxLength);
  }

  const combined = `${baseDescription} ${trimmedFacet}`;

  return truncateWithEllipsis(combined, maxLength);
};
