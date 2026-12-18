import { LOGIN_FEATURES } from "src/components/Login/loginFeatures.constants";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";

export type PublicShareUnavailableKind = "crate" | "playlist";

const UNAVAILABLE_LOGIN_FEATURE_IMAGE_BASE: Record<
  PublicShareUnavailableKind,
  string
> = {
  crate: "crates",
  playlist: "playlist",
};

export const publicShareUnavailableLoginFeature = (
  kind: PublicShareUnavailableKind,
) => {
  const imageBase = UNAVAILABLE_LOGIN_FEATURE_IMAGE_BASE[kind];
  const feature = LOGIN_FEATURES.find((row) => row.imageBase === imageBase);
  if (!feature) {
    throw new Error(
      `Missing login feature screenshot for public share unavailable kind: ${kind}`,
    );
  }
  return feature;
};

export const publicShareUnavailableHeading = (
  kind: PublicShareUnavailableKind,
): string =>
  kind === "crate"
    ? "This crate isn't available"
    : "This playlist isn't available";

export const PUBLIC_SHARE_UNAVAILABLE_BODY =
  "The URL may be wrong, or the owner may have made it private again." as const;

export const PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL =
  "Return to home" as const;

export const publicShareUnavailableMetadataDescription = (
  kind: PublicShareUnavailableKind,
): string =>
  kind === "crate"
    ? "This public crate isn't available. The URL may be incorrect or the owner may have made it private."
    : "This public playlist isn't available. The URL may be incorrect or the owner may have made it private.";

export const PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK: Record<
  PublicShareUnavailableKind,
  { sampleLinkLabel: string; samplePath: string }
> = {
  crate: {
    sampleLinkLabel: "See a public crate example",
    samplePath: LOGIN_DEMO_PUBLIC_CRATE_PATH,
  },
  playlist: {
    sampleLinkLabel: "See a public playlist example",
    samplePath: LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
  },
};

export const publicShareUnavailablePageTitle = (
  kind: PublicShareUnavailableKind,
): string =>
  kind === "crate" ? "Public crate unavailable" : "Public playlist unavailable";
