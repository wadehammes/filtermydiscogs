"use client";

import classNames from "classnames";
import { LoginFeatureVisual } from "src/components/Login/LoginFeatureVisual.component";
import type { LoginFeature } from "src/components/Login/loginFeatures.constants";
import { ScrollRevealOnce } from "src/components/ScrollReveal/ScrollReveal.component";
import {
  LOGIN_FEATURE_SCROLL_REVEAL_ROOT_MARGIN,
  LOGIN_FEATURE_SCROLL_REVEAL_THRESHOLD,
} from "src/constants/loginFeatureScrollReveal.constants";
import {
  SCROLL_REVEAL_ONCE_ROOT_MARGIN,
  SCROLL_REVEAL_ONCE_THRESHOLD,
} from "src/hooks/useScrollRevealInView.hook";
import scrollRevealStyles from "src/styles/modules/scroll-reveal.module.css";
import typography from "src/styles/modules/typography.module.css";
import styles from "./LoginFeatureRow.module.css";

type LoginFeatureRowProps = {
  feature: LoginFeature;
  index: number;
};

export const LoginFeatureRow = ({ feature, index }: LoginFeatureRowProps) => {
  const isFirstRow = index === 0;

  return (
    <section
      className={classNames(styles.featureRow, {
        [styles.featureRowReverse]: index % 2 === 1,
      })}
      aria-labelledby={`feature-${index}`}
    >
      <ScrollRevealOnce
        as="div"
        rootMargin={
          isFirstRow
            ? SCROLL_REVEAL_ONCE_ROOT_MARGIN
            : LOGIN_FEATURE_SCROLL_REVEAL_ROOT_MARGIN
        }
        threshold={
          isFirstRow
            ? SCROLL_REVEAL_ONCE_THRESHOLD
            : LOGIN_FEATURE_SCROLL_REVEAL_THRESHOLD
        }
        className={classNames(
          scrollRevealStyles.onceAllowOverflow,
          styles.featureRowReveal,
        )}
      >
        <div className={styles.featureCopy}>
          <h2 id={`feature-${index}`} className={typography.sectionHeading}>
            {feature.title}
          </h2>
          <p className={typography.bodyText}>{feature.description}</p>
        </div>
        <LoginFeatureVisual
          className={styles.featureVisual}
          imageBase={feature.imageBase}
          alt={feature.imageAlt}
          themeIndependent={feature.themeIndependent}
        />
      </ScrollRevealOnce>
    </section>
  );
};
