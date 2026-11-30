"use client";

import { useAtomValue } from "jotai";
import { collectionCommandPaletteOpenAtom } from "src/atoms/collectionCommandPaletteUi.atoms";
import { ReleaseModal } from "src/components/ReleaseModal/ReleaseModal.component";
import { BELOW_DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import type { DiscogsRelease } from "src/types";
import { definedProps } from "src/utils/definedProps";

interface ReleaseModalLazyOverlayProps {
  release: DiscogsRelease | null;
  onClose: () => void;
  onReleaseClick?: (instanceId: string) => void;
}

export const ReleaseModalLazyOverlay = ({
  release,
  onClose,
  onReleaseClick,
}: ReleaseModalLazyOverlayProps) => {
  const collectionCommandPaletteOpen = useAtomValue(
    collectionCommandPaletteOpenAtom,
  );
  const aboveBottomDrawer = useMediaQuery(BELOW_DESKTOP_LAYOUT_MEDIA_QUERY);

  if (!release) {
    return null;
  }

  return (
    <ReleaseModal
      key={String(release.instance_id)}
      isOpen={true}
      release={release}
      onClose={onClose}
      aboveBottomDrawer={aboveBottomDrawer}
      aboveCollectionCommandPalette={collectionCommandPaletteOpen}
      {...definedProps({ onReleaseClick })}
    />
  );
};
