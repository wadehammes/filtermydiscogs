import { siteCanonicalUrl } from "src/constants/siteMetadata";
import { buildSchemaOrgGraph } from "src/utils/structuredData/buildSchemaOrgGraph";
import { siteGraphIds } from "src/utils/structuredData/siteGraphIds";

export type PublicCrateJsonLdInput = {
  name: string;
  username: string | null;
  releaseCount: number;
};

export const buildPublicCrateJsonLd = (
  crateId: string,
  input: PublicCrateJsonLdInput,
): Record<string, unknown> => {
  const canonical = siteCanonicalUrl(`/crate/${crateId}`);
  const description =
    input.username !== null
      ? `Public crate by ${input.username} on FilterMyDisco.gs`
      : "Public crate on FilterMyDisco.gs";

  return buildSchemaOrgGraph([
    {
      "@type": "CollectionPage",
      "@id": `${canonical}#crate`,
      name: input.name,
      url: canonical,
      description,
      numberOfItems: input.releaseCount,
      publisher: { "@id": siteGraphIds().website },
    },
  ]);
};
