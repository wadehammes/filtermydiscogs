import { PublicShareUnavailableNotFoundLayout } from "src/components/PublicShareUnavailable/PublicShareUnavailableNotFoundLayout";
import { getPublicShareUnavailableMetadata } from "src/lib/public-share-unavailable-metadata.server";

export const metadata = getPublicShareUnavailableMetadata("playlist");

export default function PublicPlaylistNotFound() {
  return <PublicShareUnavailableNotFoundLayout kind="playlist" />;
}
