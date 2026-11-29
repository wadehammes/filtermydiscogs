import classNames from "classnames";
import { CollectionCommandSetListPreviewCover } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewCover.component";
import { CollectionCommandSetListRolePill } from "src/components/CollectionCommandPalette/CollectionCommandSetListRolePill.component";
import crateItemStyles from "src/components/CrateDrawerReleaseItem/CrateDrawerReleaseItem.module.css";
import { COLLECTION_COMMAND_REPORT_PICK_LABEL } from "src/constants/collectionCommand.constants";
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
    <p
      className={classNames(styles.previewLine, styles.setListPreviewHeadline)}
    >
      <span className={styles.previewLineCount}>
        {pickCount}-record set · {setTitle}
      </span>
      <span className={styles.previewLineTail}>{arcSummary}</span>
    </p>
    {confidenceNotes ? (
      <p className={styles.setListPreviewNote}>{confidenceNotes}</p>
    ) : null}
    <ol className={styles.setListPreviewRows}>
      {rows.map((row, index) => (
        <li
          key={`${row.releaseId}-${row.position}`}
          className={styles.setListPreviewRow}
        >
          <span className={styles.setListPreviewPosition}>{index + 1}.</span>
          <CollectionCommandSetListPreviewCover
            coverImageUrl={row.coverImageUrl}
            coverImageAlt={row.coverImageAlt}
            releaseTitle={row.title}
            {...(row.instanceId ? { instanceId: row.instanceId } : {})}
          />
          <span className={styles.setListPreviewMain}>
            <span className={styles.setListPreviewTitles}>
              <span
                className={classNames(
                  "typography-span",
                  crateItemStyles.itemArtist,
                )}
              >
                {row.artist}
              </span>
              <span
                className={classNames(
                  "typography-span",
                  crateItemStyles.itemTitle,
                )}
              >
                {row.title}
              </span>
            </span>
            <span className={styles.setListPreviewMeta}>
              <CollectionCommandSetListRolePill role={row.role} />
              <span
                className={classNames(
                  "typography-span",
                  styles.setListPreviewRationale,
                )}
              >
                {row.rationale}
              </span>
              <button
                type="button"
                className={styles.setListPreviewReportPick}
                onClick={() => {
                  onReportPick(row);
                }}
              >
                {COLLECTION_COMMAND_REPORT_PICK_LABEL}
              </button>
            </span>
          </span>
        </li>
      ))}
    </ol>
  </div>
);
