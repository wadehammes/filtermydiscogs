import { siteCanonicalUrl } from "src/constants/siteMetadata";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export type PublicCrateJsonLdInput = {
  name: string;
  username: string | null;
  releaseCount: number;
  collectionDescription?: string | null;
  facetKeywords?: readonly string[];
};

const buildPublicCrateJsonLdFallbackDescription = (
  username: string | null,
): string =>
  username !== null
    ? `Public crate by ${username} on FilterMyDisco.gs`
    : "Public crate on FilterMyDisco.gs";

export const buildPublicCrateJsonLd = (
  crateId: string,
  input: PublicCrateJsonLdInput,
): Record<string, unknown> => {
  const canonical = siteCanonicalUrl(`/crate/${crateId}`);
  const trimmedCollectionDescription =
    input.collectionDescription?.trim() ?? "";
  const description =
    trimmedCollectionDescription.length > 0
      ? trimmedCollectionDescription
      : buildPublicCrateJsonLdFallbackDescription(input.username);

  const collectionPage: Record<string, unknown> = {
    "@type": "CollectionPage",
    "@id": `${canonical}#crate`,
    name: input.name,
    url: canonical,
    description,
    numberOfItems: input.releaseCount,
    publisher: { "@id": siteGraphIds().website },
  };

  if (input.facetKeywords && input.facetKeywords.length > 0) {
    collectionPage.keywords = input.facetKeywords.join(", ");
  }

  return buildSchemaOrgGraph([collectionPage]);
};
