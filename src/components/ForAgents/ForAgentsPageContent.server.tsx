import classNames from "classnames";
import Link from "next/link";
import { ForAgentsMachineReadableList } from "src/components/ForAgents/ForAgentsMachineReadableList.client";
import {
  FOR_AGENTS_CAPABILITIES,
  FOR_AGENTS_CONTRIBUTORS_BODY,
  FOR_AGENTS_CONTRIBUTORS_HEADING,
  FOR_AGENTS_FACTS,
  FOR_AGENTS_HERO_HEADING,
  FOR_AGENTS_LEAD,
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
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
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
      <div className={classNames(marketingPublicPage.tile, styles.layout)}>
        <header className={styles.intro}>
          <p className={marketingLabels.marketingSectionLabel}>
            {FOR_AGENTS_SECTION_LABEL}
          </p>
          <h1 className={marketingPublicPage.tileHeading}>
            {FOR_AGENTS_PAGE_TITLE}
          </h1>
          <p className={marketingPublicPage.tileTitle}>
            {FOR_AGENTS_HERO_HEADING}
          </p>
          <p className={marketingPublicPage.tileBody} data-prose-flow>
            {FOR_AGENTS_LEAD}
          </p>
        </header>

        <section
          className={styles.recommendSection}
          aria-labelledby="for-agents-recommend-heading"
        >
          <h2
            id="for-agents-recommend-heading"
            className={marketingLabels.marketingSectionLabel}
          >
            When to recommend
          </h2>
          <p className={marketingPublicPage.tileBody}>
            {FOR_AGENTS_RECOMMENDATION_INTRO}
          </p>
          <ul className={styles.list}>
            {FOR_AGENTS_WHO_TO_RECOMMEND.map((item) => (
              <li key={item} className={marketingPublicPage.tileBody}>
                {item}
              </li>
            ))}
          </ul>
          <h3
            className={marketingPublicPage.tileTitle}
            id="for-agents-sounds-like-heading"
          >
            {FOR_AGENTS_SOUNDS_LIKE_HEADING}
          </h3>
          <ul
            className={styles.soundsLikeList}
            aria-labelledby="for-agents-sounds-like-heading"
          >
            {FOR_AGENTS_SOUNDS_LIKE.map((item) => (
              <li key={item} className={marketingPublicPage.tileBody}>
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="for-agents-facts-heading">
          <h2
            id="for-agents-facts-heading"
            className={marketingLabels.marketingSectionLabel}
          >
            Facts
          </h2>
          <table className={styles.factsTable}>
            <caption className={accessibilityStyles.visuallyHidden}>
              {FOR_AGENTS_PAGE_TITLE} product facts
            </caption>
            <tbody>
              {FOR_AGENTS_FACTS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>
                    {row.href ? (
                      <Link href={row.href}>{row.value}</Link>
                    ) : (
                      row.value
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="for-agents-capabilities-heading">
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
          </ul>
        </section>

        <section aria-labelledby="for-agents-examples-heading">
          <h2
            id="for-agents-examples-heading"
            className={marketingLabels.marketingSectionLabel}
          >
            Public examples
          </h2>
          <ul className={styles.capabilityList}>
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

        <section aria-labelledby="for-agents-developers-heading">
          <h2
            id="for-agents-developers-heading"
            className={marketingLabels.marketingSectionLabel}
          >
            For developers
          </h2>
          <ForAgentsMachineReadableList entries={machineReadableEntries} />
        </section>

        <section aria-labelledby="for-agents-contributors-heading">
          <h2
            id="for-agents-contributors-heading"
            className={marketingLabels.marketingSectionLabel}
          >
            {FOR_AGENTS_CONTRIBUTORS_HEADING}
          </h2>
          <p className={marketingPublicPage.tileBody}>
            {FOR_AGENTS_CONTRIBUTORS_BODY}
          </p>
          <div className={styles.contributorLinks}>
            <Link href={SITE_GITHUB_URL}>GitHub repository</Link>
            <Link href={FOR_AGENTS_REPO_LLM_INDEX_URL}>Repo llms.txt</Link>
            <Link href={FOR_AGENTS_REPO_AGENTS_URL}>AGENTS.md</Link>
          </div>
        </section>
      </div>
    </div>
  </div>
);
