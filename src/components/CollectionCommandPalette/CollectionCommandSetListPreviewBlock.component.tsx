import classNames from "classnames";
import { CollectionCommandSetListPreviewPickRow } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewPickRow.component";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import styles from "./CollectionCommandPalette.module.css";

type CollectionCommandSetListPreviewBlockProps = {
  pickCount: number;
  setTitle: string;
  arcSummary: string;
  rows: readonly CollectionCommandSetListPreviewRow[];
  confidenceNotes?: string | undefined;
  onReportPick: (row: CollectionCommandSetListPreviewRow) => void;
};

export const CollectionCommandSetListPreviewBlock = ({
  pickCount,
  setTitle,
  arcSummary,
  rows,
  confidenceNotes,
  onReportPick,
}: CollectionCommandSetListPreviewBlockProps) => (
  <div
    className={classNames(styles.previewSection, styles.setListPreviewSection)}
    role="status"
  >
    <div className={styles.setListPreviewIntro}>
      <p
        className={classNames(
          styles.previewLine,
          styles.setListPreviewHeadline,
        )}
      >
        <span className={styles.previewLineCount}>
          {pickCount}-record set · {setTitle}
        </span>
        <span className={styles.previewLineTail}>{arcSummary}</span>
      </p>
      {confidenceNotes ? (
        <p className={styles.setListPreviewNote}>{confidenceNotes}</p>
      ) : null}
    </div>
    <ol className={styles.setListPreviewRows}>
      {rows.map((row) => (
        <li
          key={`${row.releaseId}-${row.position}`}
          className={styles.setListPreviewRow}
        >
          <CollectionCommandSetListPreviewPickRow
            onReportPick={onReportPick}
            row={row}
          />
        </li>
      ))}
    </ol>
  </div>
);
