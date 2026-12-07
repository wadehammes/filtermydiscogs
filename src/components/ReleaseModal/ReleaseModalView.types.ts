import type { DiscogsRelease } from "src/types";

export type ReleaseModalSimilarShellProps = {
  similarReleases: DiscogsRelease[];
  totalSimilarMatchCount: number;
  similarPageCount: number;
  similarPageIndex: number;
  canGoSimilarPagePrev: boolean;
  canGoSimilarPageNext: boolean;
  onReleaseClick?: (instanceId: string) => void;
  onSimilarPagePrev?: () => void;
  onSimilarPageNext?: () => void;
  showSimilarEmpty?: boolean;
};

export interface ReleaseModalShellProps {
  isOpen: boolean;
  release: DiscogsRelease;
  onClose: () => void;
  onReleaseClick?: (instanceId: string) => void;
  aboveBottomDrawer?: boolean;
  aboveCollectionCommandPalette?: boolean;
  showSimilarSection: boolean;
  showAsideSimilar: boolean;
  showInlineSimilar: boolean;
  isSimilarLoading: boolean;
  similarShellProps: ReleaseModalSimilarShellProps;
}
