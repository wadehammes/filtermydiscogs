import classNames from "classnames";
import Image from "next/image";
import type React from "react";
import { memo, useCallback } from "react";
import { ReleaseCrateMenu } from "src/components/ReleaseCard/ReleaseCrateMenu.component";
import { ReleaseNotes } from "src/components/ReleaseNotes/ReleaseNotes.component";
import { useCrateState } from "src/context/crate.context";
import { useSelectedStyles } from "src/hooks/useFilterAtoms.hook";
import { usePillClickHandler } from "src/hooks/usePillClickHandler.hook";
import { useReleaseCardOpenHandler } from "src/hooks/useReleaseCardOpenHandler.hook";
import textActionStyles from "src/styles/modules/text-action.module.css";
import type { DiscogsArtist, ReleaseListItemProps } from "src/types";
import { cardClasses } from "src/ui/Card/cardClasses";
import { DiscogsReleaseExternalLink } from "src/ui/DiscogsExternalLink/DiscogsExternalLink.component";
import { getDiscogsReleaseUrl } from "src/ui/DiscogsExternalLink/getDiscogsReleaseUrl";
import { definedProps } from "src/utils/definedProps";
import { getReleaseImageUrl, getResourceUrl } from "src/utils/helpers";
import { getReleaseActivateProps } from "src/utils/releaseActivateProps";
import styles from "./ReleaseListItem.module.css";

const ReleaseListItemComponent = ({
  release,
  isHighlighted = false,
  onExitRandomMode,
  onReleaseClick,
}: ReleaseListItemProps) => {
  "use memo";
  const { activeCrateInstanceIds } = useCrateState();
  const inActiveCrate = activeCrateInstanceIds.has(String(release.instance_id));
  const selectedStyles = useSelectedStyles();
  const {
    labels,
    year,
    artists,
    title,
    thumb,
    styles: releaseStyles,
    cover_image,
  } = release.basic_information;
  const thumbUrl = getReleaseImageUrl({
    thumb,
    cover_image,
    width: 60,
    height: 60,
    preferCoverImage: false,
  });

  const releaseUrl = getDiscogsReleaseUrl(release);

  const labelUrl = getResourceUrl({
    resourceUrl: labels[0]?.resource_url,
    type: "label",
  });

  const getArtistUrl = useCallback((artist: DiscogsArtist) => {
    return getResourceUrl({
      resourceUrl: artist?.resource_url,
      type: "artist",
    });
  }, []);

  const handlePillClick = usePillClickHandler({
    onExitRandomMode,
  });

  const handleStylePillClick = useCallback(
    (e: React.MouseEvent, style: string) => {
      handlePillClick({
        event: e,
        value: style,
        type: "style",
      });
    },
    [handlePillClick],
  );

  const { openRelease, prefetchReleaseOpen, prefetchPointerProps, canOpen } =
    useReleaseCardOpenHandler({
      release,
      onReleaseClick,
    });

  const imageActivateProps = canOpen
    ? getReleaseActivateProps({
        onActivate: openRelease,
        ariaLabel: `Open ${title} details`,
        onFocus: prefetchReleaseOpen,
      })
    : undefined;

  return (
    <div
      data-testid="fmdReleaseListItem"
      className={classNames(cardClasses("elevated", styles.releaseItem), {
        [styles.highlighted]: isHighlighted,
        [styles.inCrate]: inActiveCrate,
      })}
      {...definedProps(prefetchPointerProps ?? {})}
    >
      <div
        className={styles.imageContainer}
        {...definedProps(imageActivateProps ?? {})}
      >
        <Image
          src={thumbUrl}
          height={60}
          width={60}
          quality={85}
          alt={title}
          loading="lazy"
          sizes="60px"
        />
      </div>

      <div className={styles.content}>
        <div className={styles.contentLeft}>
          <div className={styles.mainInfo}>
            <h3 className={styles.title}>
              {artists.map((artist, index) => {
                const artistUrl = getArtistUrl(artist);
                return (
                  <span key={artist.id ?? `${artist.name}-${index}`}>
                    {artistUrl ? (
                      <a
                        href={artistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                        className={textActionStyles.underlinedlink}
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
              -{" "}
              {releaseUrl ? (
                <a
                  href={releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => {
                    event.stopPropagation();
                  }}
                  className={textActionStyles.underlinedlink}
                  title="View release on Discogs"
                >
                  {title}
                </a>
              ) : (
                <span>{title}</span>
              )}
            </h3>
            <p className={styles.details}>
              {labelUrl ? (
                <a
                  href={labelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  className={textActionStyles.subtlelink}
                >
                  {labels[0]?.name}
                </a>
              ) : (
                labels[0]?.name
              )}{" "}
              {year !== 0 ? `— ${year}` : ""}
            </p>
            <ReleaseNotes release={release} />
          </div>

          <div className={styles.styles}>
            {releaseStyles && releaseStyles.length > 0 && (
              <div className={styles.stylesContainer}>
                {releaseStyles.map((style: string) => (
                  <button
                    key={style}
                    type="button"
                    className={classNames("pill", "pillStyle", {
                      pillSelected: selectedStyles.includes(style),
                    })}
                    onClick={(e) => handleStylePillClick(e, style)}
                    aria-label={`Filter by ${style} style`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={styles.actions}>
          <ReleaseCrateMenu
            release={release}
            triggerVariant="custom"
            triggerStyle="text"
            actionClass={() => styles.crateButton}
          />
          <DiscogsReleaseExternalLink
            release={release}
            variant="text"
            onClick={(event) => {
              event.stopPropagation();
            }}
          />
        </div>
      </div>
    </div>
  );
};

export const ReleaseListItem = memo(ReleaseListItemComponent);
