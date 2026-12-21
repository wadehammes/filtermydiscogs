"use client";

import classNames from "classnames";
import Link from "next/link";
import {
  ABOUT_GITHUB_LICENSE_URL,
  ABOUT_GITHUB_LINKS,
  ABOUT_GITHUB_TILE_BODY,
  ABOUT_GITHUB_TILE_TITLE,
  ABOUT_LEGAL_TILE_BODY,
  ABOUT_PAGE_BODY,
  ABOUT_SUPPORT_EMAIL,
  ABOUT_WHY_HEADING,
  ABOUT_WHY_PARAGRAPHS,
  ABOUT_WHY_SIGNOFF,
} from "src/constants/about.constants";
import { SITE_NAME, SITE_TAGLINE } from "src/constants/siteMetadata";
import { SUPPORT_SECTION_ID } from "src/constants/supportProjectToast.constants";
import { useHashScrollOnMount } from "src/hooks/useHashScrollOnMount.hook";
import FMDIcon from "src/styles/icons/fmd-icon.svg";
import marketingLabels from "src/styles/modules/marketing-labels.module.css";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import typography from "src/styles/modules/typography.module.css";
import styles from "./About.module.css";
import { AboutDonationSection } from "./AboutDonationSection.component";

export const AboutClient = () => {
  useHashScrollOnMount(SUPPORT_SECTION_ID);

  return (
    <div className={marketingPublicPage.page} data-testid="fmdAbout">
      <div className={marketingPublicPage.pageInner}>
        <div
          className={classNames(marketingPublicPage.tileGridBase, styles.bento)}
        >
          <header
            className={classNames(marketingPublicPage.tile, styles.tileHero)}
          >
            <div className={styles.introBrand}>
              <FMDIcon aria-label={SITE_NAME} className={styles.introIcon} />
            </div>
            <div className={styles.introCopy} data-prose-flow>
              <div className={styles.introTitle}>
                <p className={marketingLabels.marketingSectionLabel}>About</p>
                <h1 className={marketingPublicPage.tileHeading}>
                  {SITE_TAGLINE}
                </h1>
              </div>
              <p className={marketingPublicPage.tileBody}>{ABOUT_PAGE_BODY}</p>
            </div>
          </header>

          <aside
            className={classNames(marketingPublicPage.tile, styles.tileWhy)}
            aria-labelledby="about-why-heading"
          >
            <p
              id="about-why-heading"
              className={marketingLabels.marketingSectionLabel}
            >
              {ABOUT_WHY_HEADING}
            </p>
            <div className={styles.whyBody} data-prose-flow>
              {ABOUT_WHY_PARAGRAPHS.map((paragraph, index) => (
                <p key={index} className={marketingPublicPage.tileBody}>
                  {paragraph}
                </p>
              ))}
            </div>
            <p
              className={classNames(typography.metaCaption, styles.whySignoff)}
            >
              {ABOUT_WHY_SIGNOFF}
            </p>
          </aside>

          <AboutDonationSection />

          <div className={styles.utilityRow}>
            <article
              className={classNames(
                marketingPublicPage.tile,
                styles.tileGithub,
              )}
            >
              <p className={marketingLabels.marketingSectionLabel}>Code</p>
              <h2 className={marketingPublicPage.tileTitle}>
                {ABOUT_GITHUB_TILE_TITLE}
              </h2>
              <p className={marketingPublicPage.tileBody}>
                {ABOUT_GITHUB_TILE_BODY}
              </p>
              <a
                href={ABOUT_GITHUB_LINKS.repo}
                target="_blank"
                rel="noopener noreferrer"
                className={classNames(styles.link, styles.tileLink)}
              >
                View on GitHub
              </a>
              <a
                href={ABOUT_GITHUB_LICENSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={classNames(styles.link, styles.tileLink)}
              >
                License on GitHub
              </a>
            </article>

            <article
              className={classNames(
                marketingPublicPage.tile,
                styles.tileContact,
              )}
            >
              <p className={marketingLabels.marketingSectionLabel}>Contact</p>
              <h2 className={marketingPublicPage.tileTitle}>Get in touch</h2>
              <dl className={styles.contactList}>
                <div className={styles.contactItem}>
                  <dt>Contact form</dt>
                  <dd>
                    <Link className={styles.link} href="/contact">
                      Send a message
                    </Link>
                  </dd>
                </div>
                <div className={styles.contactItem}>
                  <dt>Email</dt>
                  <dd>
                    <a
                      className={styles.link}
                      href={`mailto:${ABOUT_SUPPORT_EMAIL}`}
                    >
                      {ABOUT_SUPPORT_EMAIL}
                    </a>
                  </dd>
                </div>
                <div className={styles.contactItem}>
                  <dt>Ideas</dt>
                  <dd>
                    <a
                      className={styles.link}
                      href={ABOUT_GITHUB_LINKS.discussions}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Discussions
                    </a>
                  </dd>
                </div>
                <div className={styles.contactItem}>
                  <dt>Bugs</dt>
                  <dd>
                    <a
                      className={styles.link}
                      href={ABOUT_GITHUB_LINKS.issues}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Issues
                    </a>
                  </dd>
                </div>
              </dl>
            </article>

            <article
              className={classNames(marketingPublicPage.tile, styles.tileLegal)}
            >
              <p className={marketingLabels.marketingSectionLabel}>Legal</p>
              <h2 className={marketingPublicPage.tileTitle}>Terms & data</h2>
              <p className={marketingPublicPage.tileBody}>
                {ABOUT_LEGAL_TILE_BODY}
              </p>
              <ul className={styles.legalLinkList}>
                <li>
                  <Link href="/faq" className={styles.link}>
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/legal" className={styles.link}>
                    Terms & Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/legal#software" className={styles.link}>
                    Software license
                  </Link>
                </li>
                <li>
                  <Link href="/legal#cookies" className={styles.link}>
                    Cookies
                  </Link>
                </li>
                <li>
                  <Link href="/legal#data-management" className={styles.link}>
                    Delete account
                  </Link>
                </li>
              </ul>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
};
