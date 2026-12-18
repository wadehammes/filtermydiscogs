import { PublicShareUnavailableNotFoundLayout } from "src/components/PublicShareUnavailable/PublicShareUnavailableNotFoundLayout";
import { getPublicShareUnavailableMetadata } from "src/lib/public-share-unavailable-metadata.server";

export const metadata = getPublicShareUnavailableMetadata("crate");

export default function PublicCrateNotFound() {
  return <PublicShareUnavailableNotFoundLayout kind="crate" />;
}
