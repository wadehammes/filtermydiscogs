import { getMetadataSiteUrl } from "src/constants/siteMetadata";

export const siteGraphIds = () => {
  const siteUrl = getMetadataSiteUrl().replace(/\/$/, "");

  return {
    siteUrl,
    organization: `${siteUrl}#organization`,
    website: `${siteUrl}#website`,
  };
};
