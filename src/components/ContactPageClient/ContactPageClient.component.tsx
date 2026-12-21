"use client";

import classNames from "classnames";
import Link from "next/link";
import { ContactForm } from "src/components/ContactForm/ContactForm.component";
import { LoginConnectButton } from "src/components/LoginConnectButton/LoginConnectButton.component";
import {
  CONTACT_FORM_LOGIN_GATE_LEDE,
  CONTACT_FORM_PAGE_LEDE_LINES,
  CONTACT_FORM_PAGE_TITLE,
} from "src/constants/contactForm.constants";
import {
  CONTACT_PAGE_LINK_TILES,
  CONTACT_PAGE_SENTRY_BUG_REPORT_ACTION,
} from "src/constants/contactPageLinks.constants";
import { useAuth } from "src/context/auth.context";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import marketingLabels from "src/styles/modules/marketing-labels.module.css";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./ContactPageClient.module.css";

export const ContactPageClient = () => {
  const {
    state: { isAuthenticated, isLoading, reconnectUsername },
    login,
  } = useAuth();
  const showLoginGate = !isAuthenticated;

  return (
    <div className={marketingPublicPage.page} data-testid="fmdContactPage">
      <div className={marketingPublicPage.pageInner}>
        <div className={styles.layout}>
          <section
            aria-labelledby="contact-form-heading"
            className={classNames(marketingPublicPage.tile, styles.formTile)}
          >
            <h1
              className={marketingPublicPage.tileHeading}
              id="contact-form-heading"
            >
              {CONTACT_FORM_PAGE_TITLE}
            </h1>
            <h2 className={styles.pageSubtitle}>
              {CONTACT_FORM_PAGE_LEDE_LINES.map((line) => (
                <span className={styles.pageSubtitleLine} key={line}>
                  {line}
                </span>
              ))}
            </h2>
            <div className={styles.formShell}>
              <div
                className={classNames({
                  [styles.formUnderlayLocked]: showLoginGate,
                })}
                {...(showLoginGate ? { inert: true } : {})}
              >
                <ContactForm />
              </div>
              {showLoginGate ? (
                <section
                  className={styles.formOverlay}
                  data-testid="fmdContactFormLoginGate"
                  aria-labelledby="contact-form-login-gate-heading"
                >
                  <p
                    className={styles.formOverlayLede}
                    id="contact-form-login-gate-heading"
                  >
                    {CONTACT_FORM_LOGIN_GATE_LEDE}
                  </p>
                  <LoginConnectButton
                    disabled={isLoading}
                    isLoading={isLoading}
                    onClick={() => {
                      login({ returnTo: "/contact" });
                    }}
                    reconnectUsername={reconnectUsername}
                    size="md"
                  />
                </section>
              ) : null}
            </div>
          </section>

          <aside
            aria-label="Other ways to reach us"
            className={classNames(
              marketingPublicPage.tileGridBase,
              styles.linkGrid,
            )}
          >
            {CONTACT_PAGE_LINK_TILES.map((tile) => (
              <article key={tile.id} className={marketingPublicPage.tile}>
                <div className={styles.tileMain}>
                  <p className={marketingLabels.marketingSectionLabel}>
                    {tile.eyebrow}
                  </p>
                  <h3 className={marketingPublicPage.tileTitle}>
                    {tile.title}
                  </h3>
                  <p className={marketingPublicPage.tileBody}>{tile.body}</p>
                </div>
                <div className={styles.tileLinks}>
                  {tile.links.map((link) => {
                    const linkClassName = classNames(
                      styles.link,
                      styles.tileLink,
                    );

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
    </div>
  );
};
