"use client";

import type { ForAgentsMachineReadableEntry } from "src/constants/forAgents.constants";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./ForAgents.module.css";
import { ForAgentsCopyUrlButton } from "./ForAgentsCopyUrlButton.client";

type ForAgentsMachineReadableListProps = {
  entries: readonly ForAgentsMachineReadableEntry[];
};

export const ForAgentsMachineReadableList = ({
  entries,
}: ForAgentsMachineReadableListProps) => (
  <ul className={styles.resourceList}>
    {entries.map((resource) => (
      <li key={resource.id} className={styles.resourceRow}>
        <div className={styles.resourceCopy}>
          <p className={marketingPublicPage.tileBody}>
            <strong>{resource.label}</strong>
            {" — "}
            {resource.description}
          </p>
          <p className={styles.resourceUrl}>{resource.url}</p>
        </div>
        <ForAgentsCopyUrlButton url={resource.url} />
      </li>
    ))}
  </ul>
);
