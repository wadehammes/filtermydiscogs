"use client";

import classNames from "classnames";
import Image from "next/image";
import { usePlaybackReleaseClickHandler } from "src/context/playbackReleaseClick.context";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import styles from "./CollectionCommandPalette.module.css";

type CollectionCommandSetListPreviewCoverProps = {
  className?: string;
  instanceId?: string;
  coverImageUrl: string;
  coverImageAlt: string;
  releaseTitle: string;
};

const buildCoverOpenAriaLabel = (releaseTitle: string): string =>
  `View ${releaseTitle} release details`;

export const CollectionCommandSetListPreviewCover = ({
  className,
  instanceId,
  coverImageUrl,
  coverImageAlt,
  releaseTitle,
}: CollectionCommandSetListPreviewCoverProps) => {
  const openRelease = usePlaybackReleaseClickHandler();

  if (!instanceId) {
    return (
      <div
        className={classNames(styles.setListPreviewCover, className)}
        data-testid="fmdSetListPreviewCover"
      >
        <Image
          src={coverImageUrl}
          width={60}
          height={60}
          quality={75}
          alt={coverImageAlt}
          loading="lazy"
          sizes="60px"
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      className={classNames(
        focusRingStyles.focusring,
        styles.setListPreviewCover,
        styles.setListPreviewCoverButton,
        className,
      )}
      data-testid="fmdSetListPreviewCover"
      aria-label={buildCoverOpenAriaLabel(releaseTitle)}
      onClick={(event) => {
        event.stopPropagation();
        openRelease(instanceId);
      }}
    >
      <Image
        src={coverImageUrl}
        width={60}
        height={60}
        quality={75}
        alt=""
        aria-hidden
        loading="lazy"
        sizes="60px"
      />
    </button>
  );
};
