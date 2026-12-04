import classNames from "classnames";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import { formatDate } from "src/utils/dateHelpers";
import styles from "./ReleaseCardMeta.module.css";

interface ReleaseCardCatalogProps {
  catno?: string | null | undefined;
  className?: string | undefined;
}
export const ReleaseCardCatalog = ({
  catno,
  className,
}: ReleaseCardCatalogProps) => {
  const catnoStr = catno ? String(catno) : "";
  if (!catnoStr) {
    return null;
  }
  return (
    <div className={classNames(styles.catalogRow, className)}>
      <span className={styles.metaCatalog}>{catnoStr}</span>
    </div>
  );
};
interface ReleaseCardDateAddedProps {
  dateAdded?: string | null | undefined;
  className?: string | undefined;
}
export const ReleaseCardDateAdded = ({
  dateAdded,
  className,
}: ReleaseCardDateAddedProps) => {
  const formattedDateAdded = dateAdded ? formatDate(dateAdded) : "";
  if (!(formattedDateAdded && dateAdded)) {
    return null;
  }
  return (
    <div className={classNames(styles.catalogRow, className)}>
      <fieldset className={styles.dateAddedSegmented}>
        <legend className={accessibilityStyles.visuallyHidden}>
          Added {formattedDateAdded}
        </legend>
        <span className={styles.dateAddedLabel} aria-hidden>
          Added
        </span>
        <time
          className={styles.dateAddedValue}
          dateTime={dateAdded}
          title={`Added to collection ${formattedDateAdded}`}
        >
          {formattedDateAdded}
        </time>
      </fieldset>
    </div>
  );
};
interface ReleaseCardMetaProps {
  labelName?: string | undefined;
  labelUrl?: string | null | undefined;
  year?: number | undefined;
  catno?: string | null | undefined;
  className?: string | undefined;
  metaClassName?: string | undefined;
}
const MetaSeparator = () => {
  return (
    <span className={styles.metaSeparator} aria-hidden>
      ·
    </span>
  );
};
export const ReleaseCardMeta = ({
  labelName,
  labelUrl,
  year,
  catno,
  className,
  metaClassName,
}: ReleaseCardMetaProps) => {
  const showYear = year !== undefined && year !== 0;
  const catnoStr = catno ? String(catno) : "";
  const showCatno = Boolean(catnoStr);
  const showLabel = Boolean(labelName);
  const hasContent = showLabel || showYear || showCatno;
  if (!hasContent) {
    return null;
  }
  return (
    <div className={classNames(metaClassName ?? styles.metaLine, className)}>
      {showLabel &&
        (labelUrl ? (
          <a
            href={labelUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`View ${labelName} on Discogs`}
            onClick={(e) => {
              e.stopPropagation();
            }}
            className={styles.labelLink}
          >
            {labelName}
          </a>
        ) : (
          <span>{labelName}</span>
        ))}
      {showLabel && showYear ? <MetaSeparator /> : null}
      {showYear ? <span>{year}</span> : null}
      {(showLabel || showYear) && showCatno ? <MetaSeparator /> : null}
      {showCatno ? <span>{catnoStr}</span> : null}
    </div>
  );
};
