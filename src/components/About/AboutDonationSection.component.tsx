"use client";

import classNames from "classnames";
import { DonationCheckoutForm } from "src/components/DonationCheckoutForm/DonationCheckoutForm.component";
import { ABOUT_DONATION_BODY } from "src/constants/about.constants";
import { SITE_NAME } from "src/constants/siteMetadata";
import { SUPPORT_PROJECT_NAV_LABEL } from "src/constants/supportProjectToast.constants";
import animatedPrimaryBorderStyles from "src/styles/modules/animated-primary-border.module.css";
import marketingLabels from "src/styles/modules/marketing-labels.module.css";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./About.module.css";

export const AboutDonationSection = () => (
  <section
    id="support"
    className={classNames(
      marketingPublicPage.tile,
      styles.tileSupport,
      styles.donationSection,
      animatedPrimaryBorderStyles.highlightSurface,
    )}
    aria-labelledby="about-support"
  >
    <div className={styles.donationCopy}>
      <p
        className={classNames(
          marketingLabels.marketingSectionLabel,
          styles.donationEyebrow,
        )}
      >
        {SUPPORT_PROJECT_NAV_LABEL}
      </p>
      <h2
        id="about-support"
        className={classNames(
          marketingPublicPage.tileHeading,
          styles.donationHeading,
        )}
      >
        Help keep {SITE_NAME} free
      </h2>
      <p className={marketingPublicPage.tileBody}>{ABOUT_DONATION_BODY}</p>
    </div>

    <DonationCheckoutForm />
  </section>
);
