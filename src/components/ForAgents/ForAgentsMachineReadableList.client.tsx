"use client";

import type { ForAgentsMachineReadableEntry } from "src/constants/forAgents.constants";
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
      <li key={resource.id} className={styles.resourceCard}>
        <div className={styles.resourceCopy}>
          <p className={styles.resourceLabel}>{resource.label}</p>
          <p className={styles.resourceDescription}>{resource.description}</p>
          <p className={styles.resourceUrl}>{resource.url}</p>
        </div>
        <ForAgentsCopyUrlButton url={resource.url} />
      </li>
    ))}
  </ul>
);
