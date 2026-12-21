import Link from "next/link";
import { FaqAccordion } from "src/components/Faq/FaqAccordion.component";
import {
  FAQ_PAGE_RELATED_LINKS,
  FAQ_PAGE_TITLE,
  SITE_FAQ_ENTRIES,
} from "src/constants/faq.constants";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./Faq.module.css";

export const FaqPageContent = () => (
  <div className={marketingPublicPage.page} data-testid="fmdFaq">
    <div className={marketingPublicPage.pageInner}>
      <div className={styles.layout}>
        <header className={styles.pageIntro}>
          <hgroup className={styles.pageHeading}>
            <h1 className={marketingPublicPage.tileHeading} id="faq-page-title">
              {FAQ_PAGE_TITLE}
            </h1>
          </hgroup>
          <nav
            aria-labelledby="faq-related-nav-heading"
            className={styles.relatedNav}
          >
            <h2
              className={styles.relatedNavHeading}
              id="faq-related-nav-heading"
            >
              More help
            </h2>
            <ul className={styles.relatedNavList}>
              {FAQ_PAGE_RELATED_LINKS.map((link) => (
                <li key={link.href}>
                  <Link className={styles.relatedNavLink} href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <div className={styles.faqColumn}>
          <FaqAccordion entries={SITE_FAQ_ENTRIES} />
        </div>
      </div>
    </div>
  </div>
);
