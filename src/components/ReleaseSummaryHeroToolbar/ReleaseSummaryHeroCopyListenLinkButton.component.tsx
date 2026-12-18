"use client";

import classNames from "classnames";
import { useCallback } from "react";
import { IconButton } from "src/components/IconButton/IconButton.component";
import modalToolbarStyles from "src/components/ModalToolbar/ModalToolbar.module.css";
import { COPY_PUBLIC_RELEASE_LINK_LABEL } from "src/constants/publicReleaseListen.constants";
import CopyLinkListenIcon from "src/styles/icons/copy-link-thin.svg";
import type { DiscogsRelease } from "src/types";
import { copyToClipboard } from "src/utils/copyToClipboard";
import { getSiteUrl } from "src/utils/helpers";
import { parseReleaseId } from "src/utils/releaseNotes";
import { toast } from "src/utils/toast";

interface ReleaseSummaryHeroCopyListenLinkButtonProps {
  release: DiscogsRelease;
}

export const ReleaseSummaryHeroCopyListenLinkButton = ({
  release,
}: ReleaseSummaryHeroCopyListenLinkButtonProps) => {
  const releaseId = parseReleaseId(release);

  const handleClick = useCallback(async () => {
    if (releaseId === null) {
      return;
    }

    const publicReleaseUrl = `${getSiteUrl()}/release/${releaseId}`;
    const success = await copyToClipboard(publicReleaseUrl);

    if (success) {
      toast.success("Link copied to clipboard");
    } else {
      toast.error("Failed to copy link to clipboard");
    }
  }, [releaseId]);

  if (releaseId === null) {
    return null;
  }

  return (
    <IconButton
      type="button"
      variant="default"
      className={classNames(modalToolbarStyles.actionButton)}
      aria-label={COPY_PUBLIC_RELEASE_LINK_LABEL}
      title={COPY_PUBLIC_RELEASE_LINK_LABEL}
      iconClassName={modalToolbarStyles.actionIcon}
      onClick={() => {
        void handleClick();
      }}
    >
      <CopyLinkListenIcon />
    </IconButton>
  );
};
