"use client";

import { FOR_AGENTS_MACHINE_READABLE } from "src/constants/forAgents.constants";
import marketingPublicPage from "src/styles/modules/marketing-public-page.module.css";
import styles from "./ForAgents.module.css";
import { ForAgentsCopyUrlButton } from "./ForAgentsCopyUrlButton.client";

type ForAgentsMachineReadableListProps = {
  resolveUrl: (pathname: string) => string;
};

export const ForAgentsMachineReadableList = ({
  resolveUrl,
}: ForAgentsMachineReadableListProps) => (
  <ul className={styles.resourceList}>
    {FOR_AGENTS_MACHINE_READABLE.map((resource) => {
      const url = resolveUrl(resource.pathname);
      return (
        <li key={resource.id} className={styles.resourceRow}>
          <div className={styles.resourceCopy}>
            <p className={marketingPublicPage.tileBody}>
              <strong>{resource.label}</strong>
              {" — "}
              {resource.description}
            </p>
            <p className={styles.resourceUrl}>{url}</p>
          </div>
          <ForAgentsCopyUrlButton url={url} />
        </li>
      );
    })}
  </ul>
);
