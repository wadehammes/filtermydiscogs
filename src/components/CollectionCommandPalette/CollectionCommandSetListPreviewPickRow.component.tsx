import classNames from "classnames";
import { CollectionCommandSetListPreviewCover } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewCover.component";
import { CollectionCommandSetListRolePill } from "src/components/CollectionCommandPalette/CollectionCommandSetListRolePill.component";
import crateItemStyles from "src/components/CrateDrawerReleaseItem/CrateDrawerReleaseItem.module.css";
import { COLLECTION_COMMAND_REPORT_PICK_LABEL } from "src/constants/collectionCommand.constants";
import { QuestionThinIcon } from "src/styles/icons/QuestionThinIcon.component";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import type { CollectionCommandSetListPreviewRow } from "src/utils/collectionCommandSetListReleases";
import { definedProps } from "src/utils/definedProps";
import styles from "./CollectionCommandPalette.module.css";

export type CollectionCommandSetListPreviewPickRowProps = {
  coverClassName?: string;
  metaClassName?: string;
  onReportPick?: (row: CollectionCommandSetListPreviewRow) => void;
  rationaleClassName?: string;
  roleAboveTitles?: boolean;
  row: CollectionCommandSetListPreviewRow;
  textStackClassName?: string;
};

export const CollectionCommandSetListPreviewPickRow = ({
  coverClassName,
  metaClassName,
  onReportPick,
  rationaleClassName,
  roleAboveTitles = false,
  row,
  textStackClassName,
}: CollectionCommandSetListPreviewPickRowProps) => {
  const titles = (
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
  );

  return (
    <>
      <span className={styles.setListPreviewPosition}>{row.position}.</span>
      <CollectionCommandSetListPreviewCover
        coverImageUrl={row.coverImageUrl}
        coverImageAlt={row.coverImageAlt}
        releaseTitle={row.title}
        {...definedProps({
          className: coverClassName,
          instanceId: row.instanceId,
        })}
      />
      <span className={styles.setListPreviewMain}>
        {roleAboveTitles ? (
          <span
            className={classNames(
              styles.setListPreviewTextStack,
              textStackClassName,
            )}
          >
            <CollectionCommandSetListRolePill role={row.role} />
            {titles}
          </span>
        ) : (
          titles
        )}
        <span className={classNames(styles.setListPreviewMeta, metaClassName)}>
          {roleAboveTitles ? null : (
            <CollectionCommandSetListRolePill role={row.role} />
          )}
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
              className={classNames(
                focusRingStyles.focusring,
                styles.setListPreviewReportPick,
              )}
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
};
