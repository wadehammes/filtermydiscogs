"use client";

import classNames from "classnames";
import Link from "next/link";
import { ContactForm } from "src/components/ContactForm/ContactForm.component";
import {
  CONTACT_FORM_PAGE_LEDE,
  CONTACT_FORM_PAGE_TITLE,
} from "src/constants/contactForm.constants";
import {
  CONTACT_PAGE_LINK_TILES,
  CONTACT_PAGE_SENTRY_BUG_REPORT_ACTION,
} from "src/constants/contactPageLinks.constants";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import typography from "src/styles/modules/typography.module.css";
import styles from "./ContactPageClient.module.css";

export const ContactPageClient = () => (
  <div className={styles.page} data-testid="fmdContactPage">
    <div className={styles.layout}>
      <section
        aria-labelledby="contact-form-heading"
        className={classNames(styles.tile, styles.formTile)}
      >
        <h1 className={styles.pageTitle} id="contact-form-heading">
          {CONTACT_FORM_PAGE_TITLE}
        </h1>
        <h2 className={styles.pageSubtitle}>{CONTACT_FORM_PAGE_LEDE}</h2>
        <ContactForm />
      </section>

      <aside aria-label="Other ways to reach us" className={styles.linkGrid}>
        {CONTACT_PAGE_LINK_TILES.map((tile) => (
          <article key={tile.id} className={styles.tile}>
            <div className={styles.tileMain}>
              <p className={typography.sectionEyebrow}>{tile.eyebrow}</p>
              <h3 className={styles.tileTitle}>{tile.title}</h3>
              <p className={styles.tileBody}>{tile.body}</p>
            </div>
            <div className={styles.tileLinks}>
              {tile.links.map((link) => {
                const linkClassName = classNames(styles.link, styles.tileLink);

                if (
                  "action" in link &&
                  link.action === CONTACT_PAGE_SENTRY_BUG_REPORT_ACTION
                ) {
                  return (
                    <button
                      className={linkClassName}
                      key={link.label}
                      onClick={() => {
                        runSubmitBugReport();
                      }}
                      type="button"
                    >
                      {link.label}
                    </button>
                  );
                }

                if (!("href" in link)) {
                  return null;
                }

                if ("external" in link && link.external) {
                  return (
                    <a
                      className={linkClassName}
                      href={link.href}
                      key={link.href + link.label}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {link.label}
                    </a>
                  );
                }

                return (
                  <Link
                    className={linkClassName}
                    href={link.href}
                    key={link.href + link.label}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </article>
        ))}
      </aside>
    </div>
  </div>
);
