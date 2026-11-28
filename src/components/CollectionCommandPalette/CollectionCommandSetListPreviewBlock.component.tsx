import classNames from "classnames";
import Image from "next/image";
import { CollectionCommandSetListRolePill } from "src/components/CollectionCommandPalette/CollectionCommandSetListRolePill.component";
import crateItemStyles from "src/components/CrateDrawerReleaseItem/CrateDrawerReleaseItem.module.css";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import styles from "./CollectionCommandPalette.module.css";

type CollectionCommandSetListPreviewBlockProps = {
  pickCount: number;
  setTitle: string;
  arcSummary: string;
  rows: readonly CollectionCommandSetListPreviewRow[];
  confidenceNotes?: string | undefined;
};

export const CollectionCommandSetListPreviewBlock = ({
  pickCount,
  setTitle,
  arcSummary,
  rows,
  confidenceNotes,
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
          <div className={styles.setListPreviewCover}>
            <Image
              src={row.coverImageUrl}
              width={60}
              height={60}
              quality={100}
              alt={row.coverImageAlt}
              loading="lazy"
              sizes="60px"
            />
          </div>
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
            </span>
          </span>
        </li>
      ))}
    </ol>
  </div>
);
