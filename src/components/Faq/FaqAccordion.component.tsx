"use client";

import classNames from "classnames";
import { CollapsibleDisclosure } from "src/components/CollapsibleDisclosure/CollapsibleDisclosure.component";
import { FaqAnswerBody } from "src/components/Faq/FaqAnswerBody.component";
import { FaqSeeAlso } from "src/components/Faq/FaqSeeAlso.component";
import { useFaqHashSync } from "src/components/Faq/useFaqHashSync.hook";
import type { SiteFaqEntry } from "src/constants/faq.constants";
import { faqEntryQuestionId } from "src/constants/faqAnswerShape.constants";
import styles from "./Faq.module.css";

type FaqAccordionProps = {
  entries: readonly SiteFaqEntry[];
};

export const FaqAccordion = ({ entries }: FaqAccordionProps) => {
  const {
    hashHighlightEntryId,
    openEntryIds,
    setEntryOpen,
    syncFromWindowHash,
  } = useFaqHashSync();

  return (
    <div className={styles.faqList}>
      {entries.map((entry) => (
        <CollapsibleDisclosure
          key={entry.id}
          className={classNames({
            [styles.hashHighlight]: hashHighlightEntryId === entry.id,
          })}
          headingId={faqEntryQuestionId(entry.id)}
          onOpenChange={(open) => setEntryOpen(entry.id, open)}
          open={openEntryIds.has(entry.id)}
          panelId={`faq-${entry.id}-answer`}
          title={entry.question}
          triggerTypography="sans"
        >
          <FaqAnswerBody parts={entry.answerParts} />
          {entry.seeAlso ? (
            <FaqSeeAlso
              entryId={entry.id}
              links={entry.seeAlso}
              onHashNavigate={syncFromWindowHash}
            />
          ) : null}
        </CollapsibleDisclosure>
      ))}
    </div>
  );
};
