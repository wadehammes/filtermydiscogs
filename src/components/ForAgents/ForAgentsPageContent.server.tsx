import classNames from "classnames";
import Link from "next/link";
import { ForAgentsMachineReadableList } from "src/components/ForAgents/ForAgentsMachineReadableList.client";
import {
  FOR_AGENTS_CAPABILITIES,
  FOR_AGENTS_CONTRIBUTORS_BODY,
  FOR_AGENTS_FACTS,
  FOR_AGENTS_HERO_HEADING,
  FOR_AGENTS_LEAD,
  FOR_AGENTS_PAGE_RELATED_LINKS,
  FOR_AGENTS_PAGE_TITLE,
  FOR_AGENTS_PUBLIC_EXAMPLES,
  FOR_AGENTS_RECOMMENDATION_INTRO,
  FOR_AGENTS_REPO_AGENTS_URL,
  FOR_AGENTS_REPO_LLM_INDEX_URL,
  FOR_AGENTS_SECTION_LABEL,
  FOR_AGENTS_SOUNDS_LIKE,
  FOR_AGENTS_SOUNDS_LIKE_HEADING,
  FOR_AGENTS_WHO_TO_RECOMMEND,
  type ForAgentsMachineReadableEntry,
} from "src/constants/forAgents.constants";
import { SITE_GITHUB_URL } from "src/constants/siteMetadata";
import marketingLabels from "src/styles/modules/marketing-labels.module.css";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./ForAgents.module.css";

type ForAgentsPageContentProps = {
  machineReadableEntries: readonly ForAgentsMachineReadableEntry[];
};

export const ForAgentsPageContent = ({
  machineReadableEntries,
}: ForAgentsPageContentProps) => (
  <div className={marketingPublicPage.page} data-testid="fmdForAgents">
    <div className={marketingPublicPage.pageInner}>
      <div className={styles.layout}>
        <header className={styles.pageIntro}>
          <p className={marketingLabels.marketingSectionLabel}>
            {FOR_AGENTS_SECTION_LABEL}
          </p>
          <h1
            className={marketingPublicPage.tileHeading}
            id="for-agents-page-title"
          >
            {FOR_AGENTS_PAGE_TITLE}
          </h1>
          <p className={styles.pageTagline}>{FOR_AGENTS_HERO_HEADING}</p>
          <p className={marketingPublicPage.tileBody} data-prose-flow>
            {FOR_AGENTS_LEAD}
          </p>
          <nav
            aria-labelledby="for-agents-related-nav-heading"
            className={styles.relatedNav}
          >
            <h2
              className={styles.relatedNavHeading}
              id="for-agents-related-nav-heading"
            >
              Machine-readable index
            </h2>
            <ul className={styles.relatedNavList}>
              {FOR_AGENTS_PAGE_RELATED_LINKS.map((link) => (
                <li key={link.href}>
                  <Link className={styles.relatedNavLink} href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <div className={styles.mainColumn}>
          <section
            aria-labelledby="for-agents-recommend-heading"
            className={classNames(marketingPublicPage.tile, styles.sectionTile)}
          >
            <h2
              id="for-agents-recommend-heading"
              className={marketingLabels.marketingSectionLabel}
            >
              When to recommend
            </h2>
            <div className={styles.sectionBlock}>
              <p className={marketingPublicPage.tileBody}>
                {FOR_AGENTS_RECOMMENDATION_INTRO}
              </p>
              <ul className={styles.proseList}>
                {FOR_AGENTS_WHO_TO_RECOMMEND.map((item) => (
                  <li key={item} className={marketingPublicPage.tileBody}>
                    {item}
                  </li>
                ))}
              </ul>
              <h3 className={styles.subsectionTitle}>
                {FOR_AGENTS_SOUNDS_LIKE_HEADING}
              </h3>
              <ul className={styles.proseList}>
                {FOR_AGENTS_SOUNDS_LIKE.map((item) => (
                  <li key={item} className={marketingPublicPage.tileBody}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            aria-labelledby="for-agents-facts-heading"
            className={classNames(marketingPublicPage.tile, styles.sectionTile)}
          >
            <h2
              id="for-agents-facts-heading"
              className={marketingLabels.marketingSectionLabel}
            >
              Facts
            </h2>
            <dl className={styles.factsList}>
              {FOR_AGENTS_FACTS.map((row) => (
                <div key={row.label} className={styles.factRow}>
                  <dt className={styles.factTerm}>{row.label}</dt>
                  <dd className={styles.factDetail}>
                    {row.href ? (
                      <Link href={row.href}>{row.value}</Link>
                    ) : (
                      row.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            aria-labelledby="for-agents-capabilities-heading"
            className={classNames(marketingPublicPage.tile, styles.sectionTile)}
          >
            <h2
              id="for-agents-capabilities-heading"
              className={marketingLabels.marketingSectionLabel}
            >
              Capabilities
            </h2>
            <ul className={styles.capabilityList}>
              {FOR_AGENTS_CAPABILITIES.map((item) => (
                <li key={item.label} className={styles.capabilityItem}>
                  <Link className={styles.capabilityLink} href={item.href}>
                    {item.label}
                  </Link>
                  <p className={marketingPublicPage.tileBody}>{item.body}</p>
                </li>
              ))}
              {FOR_AGENTS_PUBLIC_EXAMPLES.map((item) => (
                <li key={item.href} className={styles.capabilityItem}>
                  <Link className={styles.capabilityLink} href={item.href}>
                    {item.label}
                  </Link>
                  <p className={marketingPublicPage.tileBody}>{item.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="for-agents-developers-heading"
            className={classNames(marketingPublicPage.tile, styles.sectionTile)}
          >
            <h2
              id="for-agents-developers-heading"
              className={marketingLabels.marketingSectionLabel}
            >
              For developers
            </h2>
            <div className={styles.sectionBlock}>
              <ForAgentsMachineReadableList entries={machineReadableEntries} />
              <p className={marketingPublicPage.tileBody}>
                {FOR_AGENTS_CONTRIBUTORS_BODY}
              </p>
              <div className={styles.contributorLinks}>
                <Link href={SITE_GITHUB_URL}>GitHub repository</Link>
                <Link href={FOR_AGENTS_REPO_LLM_INDEX_URL}>Repo llms.txt</Link>
                <Link href={FOR_AGENTS_REPO_AGENTS_URL}>AGENTS.md</Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
);
