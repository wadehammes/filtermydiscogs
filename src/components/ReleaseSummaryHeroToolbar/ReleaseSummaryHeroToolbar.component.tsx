"use client";

import classNames from "classnames";
import { ReleaseCrateMenu } from "src/components/ReleaseCard/ReleaseCrateMenu.component";
import { ReleaseSummaryHeroCopyListenLinkButton } from "src/components/ReleaseSummaryHeroToolbar/ReleaseSummaryHeroCopyListenLinkButton.component";
import type { DiscogsRelease } from "src/types";
import { DiscogsReleaseExternalLink } from "src/ui/DiscogsExternalLink/DiscogsExternalLink.component";
import { ModalToolbar } from "src/ui/ModalToolbar/ModalToolbar.component";
import modalToolbarStyles from "src/ui/ModalToolbar/ModalToolbar.module.css";
import { definedProps } from "src/utils/definedProps";

interface ReleaseSummaryHeroToolbarProps {
  release: DiscogsRelease;
  onClose?: () => void;
}

export const ReleaseSummaryHeroToolbar = ({
  release,
  onClose,
}: ReleaseSummaryHeroToolbarProps) => {
  return (
    <ModalToolbar {...definedProps({ onClose })}>
      <ReleaseCrateMenu
        release={release}
        portaled
        triggerVariant="custom"
        actionClass={(active) =>
          classNames(modalToolbarStyles.actionButton, {
            [modalToolbarStyles.actionButtonActive]: active,
          })
        }
      />
      <ReleaseSummaryHeroCopyListenLinkButton release={release} />
      <DiscogsReleaseExternalLink release={release} variant="toolbar" />
    </ModalToolbar>
  );
};
