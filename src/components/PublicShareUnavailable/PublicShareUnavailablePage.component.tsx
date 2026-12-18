"use client";

import Link from "next/link";
import { LoginFeatureVisual } from "src/components/Login/LoginFeatureVisual.component";
import {
  PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
  PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import {
  PUBLIC_SHARE_UNAVAILABLE_BODY,
  PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
  PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK,
  type PublicShareUnavailableKind,
  publicShareUnavailableHeading,
  publicShareUnavailableLoginFeature,
} from "src/constants/publicShareUnavailable.constants";
import typography from "src/styles/modules/typography.module.css";
import styles from "./PublicShareUnavailablePage.module.css";

const MAIN_LABEL: Record<PublicShareUnavailableKind, string> = {
  crate: PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
  playlist: PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
};

export const PublicShareUnavailableContent = ({
  kind,
}: {
  kind: PublicShareUnavailableKind;
}) => {
  const feature = publicShareUnavailableLoginFeature(kind);
  const sample = PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK[kind];
  const featureHeadingId = `fmdPublicShareUnavailableFeature-${kind}`;

  return (
    <div className={styles.container} data-testid="fmdPublicShareUnavailable">
      <div className={styles.layout}>
        <div className={styles.statusColumn}>
          <h1 className={styles.heading}>
            {publicShareUnavailableHeading(kind)}
          </h1>
          <p className={styles.text}>{PUBLIC_SHARE_UNAVAILABLE_BODY}</p>
          <p className={styles.text}>
            <Link href="/" className={styles.inlineLink}>
              {PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL}
            </Link>
          </p>
        </div>

        <article
          className={styles.featureCard}
          data-testid={`fmdPublicShareUnavailableFeatureCard-${kind}`}
          aria-labelledby={featureHeadingId}
        >
          <LoginFeatureVisual
            className={styles.featureCardVisual}
            imageBase={feature.imageBase}
            alt={feature.imageAlt}
            themeIndependent={feature.themeIndependent}
          />
          <div className={styles.featureCardBody}>
            <p className={typography.sectionEyebrow}>{feature.eyebrow}</p>
            <h2 className={typography.sectionHeading} id={featureHeadingId}>
              {feature.title}
            </h2>
            <p className={typography.bodyText}>{feature.description}</p>
            <Link className={styles.sampleLink} href={sample.samplePath}>
              {sample.sampleLinkLabel}
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
};

export const PublicShareUnavailablePage = ({
  kind,
}: {
  kind: PublicShareUnavailableKind;
}) => (
  <main
    aria-label={MAIN_LABEL[kind]}
    data-testid={
      kind === "crate"
        ? "fmdPublicCrateUnavailable"
        : "fmdPublicPlaylistUnavailable"
    }
  >
    <PublicShareUnavailableContent kind={kind} />
  </main>
);
