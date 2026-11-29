import classNames from "classnames";
import { CollectionCommandSetListPreviewCover } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewCover.component";
import { CollectionCommandSetListRolePill } from "src/components/CollectionCommandPalette/CollectionCommandSetListRolePill.component";
import crateItemStyles from "src/components/CrateDrawerReleaseItem/CrateDrawerReleaseItem.module.css";
import { COLLECTION_COMMAND_REPORT_PICK_LABEL } from "src/constants/collectionCommand.constants";
import { QuestionThinIcon } from "src/styles/icons/QuestionThinIcon.component";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import { definedProps } from "src/utils/definedProps";
import styles from "./CollectionCommandPalette.module.css";

export type CollectionCommandSetListPreviewPickRowProps = {
  metaClassName?: string;
  onReportPick?: (row: CollectionCommandSetListPreviewRow) => void;
  rationaleClassName?: string;
  row: CollectionCommandSetListPreviewRow;
};

export const CollectionCommandSetListPreviewPickRow = ({
  metaClassName,
  onReportPick,
  rationaleClassName,
  row,
}: CollectionCommandSetListPreviewPickRowProps) => (
  <>
    <span className={styles.setListPreviewPosition}>{row.position}.</span>
    <CollectionCommandSetListPreviewCover
      coverImageUrl={row.coverImageUrl}
      coverImageAlt={row.coverImageAlt}
      releaseTitle={row.title}
      {...definedProps({ instanceId: row.instanceId })}
    />
    <span className={styles.setListPreviewMain}>
      <span className={styles.setListPreviewTitles}>
        <span
          className={classNames("typography-span", crateItemStyles.itemArtist)}
        >
          {row.artist}
        </span>
        <span
          className={classNames("typography-span", crateItemStyles.itemTitle)}
        >
          {row.title}
        </span>
      </span>
      <span className={classNames(styles.setListPreviewMeta, metaClassName)}>
        <CollectionCommandSetListRolePill role={row.role} />
        <span
          className={classNames(
            "typography-span",
            styles.setListPreviewRationale,
            rationaleClassName,
          )}
        >
          {row.rationale}
        </span>
        {onReportPick ? (
          <button
            type="button"
            className={styles.setListPreviewReportPick}
            onClick={(event) => {
              event.stopPropagation();
              onReportPick(row);
            }}
          >
            <QuestionThinIcon
              aria-hidden
              className={styles.setListPreviewReportPickIcon}
              height={12}
              width={12}
            />
            <span>{COLLECTION_COMMAND_REPORT_PICK_LABEL}</span>
          </button>
        ) : null}
      </span>
    </span>
  </>
);
