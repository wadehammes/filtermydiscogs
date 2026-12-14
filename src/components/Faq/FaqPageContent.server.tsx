import { FaqAccordion } from "src/components/Faq/FaqAccordion.component";
import pageStyles from "src/components/Page/Page.module.css";
import {
  FAQ_PAGE_LEDE,
  FAQ_PAGE_TITLE,
  SITE_FAQ_ENTRIES,
} from "src/constants/faq.constants";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./Faq.module.css";

export const FaqPageContent = () => (
  <div className={pageStyles.container} data-testid="fmdFaq">
    <div className={styles.content}>
      <header className={styles.pageIntro}>
        <hgroup className={styles.pageHeading}>
          <h1 className={marketingPublicPage.tileHeading} id="faq-page-title">
            {FAQ_PAGE_TITLE}
          </h1>
          <p className={styles.pageLede}>{FAQ_PAGE_LEDE}</p>
        </hgroup>
      </header>
      <FaqAccordion entries={SITE_FAQ_ENTRIES} />
    </div>
  </div>
);
