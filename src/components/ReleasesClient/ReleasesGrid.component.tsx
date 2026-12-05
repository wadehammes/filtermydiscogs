import {
  type CSSProperties,
  memo,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from "react";
import { MobileReleaseCard } from "src/components/ReleaseCard/MobileReleaseCard.component";
import { ReleaseCard } from "src/components/ReleaseCard/ReleaseCard.component";
import { ReleaseListItem } from "src/components/ReleaseListItem/ReleaseListItem.component";
import { ReleasesTable } from "src/components/ReleasesTable/ReleasesTable.component";
import { useCrateState } from "src/context/crate.context";
import { DiceThinIcon } from "src/styles/icons/DiceThinIcon.component";
import textActionStyles from "src/styles/modules/text-action.module.css";
import type { DiscogsRelease } from "src/types";
import { resolveCollectionPriorityCoverCount } from "src/utils/collectionPriorityCovers";
import { definedProps } from "src/utils/definedProps";
import styles from "./ReleasesGrid.module.css";

interface ReleasesGridProps {
  releases: DiscogsRelease[];
  view: "card" | "list" | "random";
  isMobile: boolean;
  isRandomMode: boolean;
  onExitRandomMode: () => void;
  onRandomClick?: () => void;
  onReleaseClick: (instanceId: string) => void;
  randomRelease?: DiscogsRelease | null;
  gridRemountKey: string;
  sidebarOpen: boolean;
}

const ReleasesGridComponent = ({
  releases,
  view,
  isMobile,
  isRandomMode,
  onExitRandomMode,
  onRandomClick,
  onReleaseClick,
  randomRelease,
  gridRemountKey,
  sidebarOpen,
}: ReleasesGridProps) => {
  "use memo";
  const { activeCrateInstanceIds } = useCrateState();
  const [viewportWidthPx, setViewportWidthPx] = useState(() =>
    typeof window === "undefined" ? 1280 : window.innerWidth,
  );

  useEffect(() => {
    const updateViewportWidth = () => {
      setViewportWidthPx(window.innerWidth);
    };

    updateViewportWidth();
    window.addEventListener("resize", updateViewportWidth);

    return () => {
      window.removeEventListener("resize", updateViewportWidth);
    };
  }, []);
  const isActuallyRandomMode = isRandomMode && view === "random";
  const isCardView = view === "card" || isActuallyRandomMode;
  const isListView = view === "list" && !isActuallyRandomMode;

  let releasesToShow = releases;
  if (isActuallyRandomMode) {
    releasesToShow = randomRelease ? [randomRelease] : [];
  }

  const gridClassName = useMemo(() => {
    if (isActuallyRandomMode) {
      return styles.releasesGridRandom;
    }

    return styles.releasesGrid;
  }, [isActuallyRandomMode]);

  const useDesktopCard = !isMobile || isActuallyRandomMode;

  const useFixedLanes = useMemo(() => {
    if (isMobile || isActuallyRandomMode) {
      return false;
    }

    const count = releasesToShow.length;
    return count >= 2 && count <= 4;
  }, [isActuallyRandomMode, isMobile, releasesToShow.length]);

  if (isListView) {
    return (
      <ReleasesTable
        releases={releasesToShow}
        onExitRandomMode={onExitRandomMode}
        onReleaseClick={onReleaseClick}
      />
    );
  }

  const fixedLaneStyle: CSSProperties | undefined = useFixedLanes
    ? ({ "--grid-lane-count": releasesToShow.length } as CSSProperties)
    : undefined;
  const priorityCoverCount = resolveCollectionPriorityCoverCount({
    isMobile,
    releaseCount: releasesToShow.length,
    viewportWidthPx,
    sidebarOpen,
  });

  return (
    <div
      className={gridClassName}
      key={`grid-${view}-${isRandomMode}`}
      {...definedProps({
        "data-fixed-lanes": useFixedLanes ? "" : undefined,
        "data-releases-random-workspace": isActuallyRandomMode
          ? true
          : undefined,
      })}
      style={fixedLaneStyle}
    >
      {releasesToShow.map((release: DiscogsRelease, index) => {
        const inActiveCrate = activeCrateInstanceIds.has(
          String(release.instance_id),
        );
        const imagePriority = index < priorityCoverCount;

        let releaseGridItem: ReactNode;
        if (isCardView && useDesktopCard) {
          releaseGridItem = (
            <ReleaseCard
              release={release}
              inActiveCrate={inActiveCrate}
              isRandomMode={isActuallyRandomMode}
              onExitRandomMode={onExitRandomMode}
              onReleaseClick={onReleaseClick}
              priority={imagePriority}
            />
          );
        } else if (isCardView) {
          releaseGridItem = (
            <MobileReleaseCard
              release={release}
              inActiveCrate={inActiveCrate}
              isRandomMode={isActuallyRandomMode}
              onExitRandomMode={onExitRandomMode}
              onReleaseClick={onReleaseClick}
              priority={imagePriority}
            />
          );
        } else {
          releaseGridItem = (
            <ReleaseListItem
              release={release}
              onExitRandomMode={onExitRandomMode}
              onReleaseClick={onReleaseClick}
            />
          );
        }

        return (
          <div
            key={`${release.instance_id}-${gridRemountKey}`}
            id={`release-${release.instance_id}`}
            className={styles.releaseItem}
          >
            {releaseGridItem}
          </div>
        );
      })}
      {isMobile && isRandomMode && onRandomClick != null ? (
        <div className={styles.randomButtonContainer}>
          <button
            type="button"
            className={styles.randomButton}
            onClick={onRandomClick}
            aria-label="Get another random release"
          >
            <DiceThinIcon width="16" height="16" />
            <span>Get Another Random Release</span>
          </button>
          <button
            type="button"
            className={textActionStyles.muted}
            onClick={onExitRandomMode}
            aria-label="Exit random mode"
          >
            Exit random mode
          </button>
        </div>
      ) : null}
    </div>
  );
};

export const ReleasesGrid = memo(
  ReleasesGridComponent,
  (prevProps, nextProps) => {
    return (
      prevProps.releases === nextProps.releases &&
      prevProps.view === nextProps.view &&
      prevProps.isMobile === nextProps.isMobile &&
      prevProps.isRandomMode === nextProps.isRandomMode &&
      prevProps.randomRelease === nextProps.randomRelease &&
      prevProps.gridRemountKey === nextProps.gridRemountKey &&
      prevProps.onExitRandomMode === nextProps.onExitRandomMode &&
      prevProps.onRandomClick === nextProps.onRandomClick &&
      prevProps.onReleaseClick === nextProps.onReleaseClick &&
      prevProps.sidebarOpen === nextProps.sidebarOpen
    );
  },
);
