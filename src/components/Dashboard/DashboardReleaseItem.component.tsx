"use client";

import classNames from "classnames";
import Image from "next/image";
import type { ReactNode } from "react";
import { useReleaseCardOpenHandler } from "src/hooks/useReleaseCardOpenHandler.hook";
import textActionStyles from "src/styles/modules/text-action.module.css";
import type { DiscogsRelease } from "src/types";
import { definedProps } from "src/utils/definedProps";
import { getResourceUrl } from "src/utils/helpers";
import { getReleaseActivateProps } from "src/utils/releaseActivateProps";
import styles from "./DashboardReleaseItem.module.css";

interface DashboardReleaseItemProps {
  release: DiscogsRelease;
  wrapText?: boolean;
  children?: React.ReactNode;
  onReleaseClick?: (instanceId: string) => void;
}

export const DashboardReleaseItem = ({
  release,
  wrapText = false,
  children,
  onReleaseClick,
}: DashboardReleaseItemProps) => {
  const { title, artists, labels, thumb, year, resource_url } =
    release.basic_information;
  const releaseUrl = getResourceUrl({
    resourceUrl: resource_url,
    type: "release",
  });
  const primaryLabel = labels[0];
  const artistNames = artists.map((a) => a.name).join(", ");
  const { openRelease, prefetchReleaseOpen, prefetchPointerProps, canOpen } =
    useReleaseCardOpenHandler({
      release,
      onReleaseClick,
    });

  const imageActivateProps = canOpen
    ? getReleaseActivateProps({
        onActivate: () => {
          openRelease();
        },
        ariaLabel: `Open release details for ${title}`,
        onFocus: prefetchReleaseOpen,
      })
    : undefined;

  const handleTitleOpen = () => {
    openRelease();
  };

  let titleContent: ReactNode = title;
  if (canOpen) {
    titleContent = (
      <button
        type="button"
        className={textActionStyles.inheritlink}
        onClick={handleTitleOpen}
      >
        {title}
      </button>
    );
  } else if (releaseUrl) {
    titleContent = (
      <a
        href={releaseUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={textActionStyles.inheritlink}
        onClick={() => {}}
      >
        {title}
      </a>
    );
  }

  return (
    <div
      className={classNames(styles.releaseItemContainer, {
        [styles.releaseItemWrap]: wrapText,
      })}
      data-testid="fmdDashboardReleaseItem"
      {...definedProps(prefetchPointerProps ?? {})}
    >
      {thumb ? (
        <div
          className={styles.imageWrapper}
          {...definedProps(imageActivateProps ?? {})}
        >
          <Image
            src={thumb}
            alt={`${title} by ${artistNames}`}
            className={styles.coverImage}
            width={48}
            height={48}
            quality={85}
            loading="lazy"
            sizes="48px"
          />
        </div>
      ) : null}
      <div className={styles.releaseInfo}>
        <div className={styles.releaseTitle}>
          {artists.map((artist, index) => {
            const artistUrl = getResourceUrl({
              resourceUrl: artist.resource_url,
              type: "artist",
            });
            return (
              <span key={`${artist.id ?? artist.name}-${index}`}>
                {artistUrl ? (
                  <a
                    href={artistUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={textActionStyles.inheritlink}
                    onClick={() => {}}
                  >
                    {artist.name}
                  </a>
                ) : (
                  artist.name
                )}
                {index < artists.length - 1 ? ", " : null}
              </span>
            );
          })}{" "}
          - {titleContent}
        </div>
        {primaryLabel != null || year > 0 ? (
          <div className={styles.releaseMeta}>
            {primaryLabel != null ? (
              <>
                {(() => {
                  const labelUrl = getResourceUrl({
                    resourceUrl: primaryLabel.resource_url,
                    type: "label",
                  });
                  if (!labelUrl) {
                    return primaryLabel.name;
                  }
                  return (
                    <a
                      href={labelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={textActionStyles.inheritlink}
                      onClick={() => {}}
                    >
                      {primaryLabel.name}
                    </a>
                  );
                })()}
                {year > 0 ? " • " : null}
              </>
            ) : null}
            {year > 0 ? year : null}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
};
