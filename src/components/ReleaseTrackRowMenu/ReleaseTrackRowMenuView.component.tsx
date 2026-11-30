"use client";

import { Menu } from "@base-ui/react/menu";
import classNames from "classnames";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconButton } from "src/components/IconButton/IconButton.component";
import {
  InlinePopoverMenu,
  inlinePopoverMenuStyles,
} from "src/components/InlinePopoverMenu/InlinePopoverMenu.component";
import type { AddPlaylistTrackBody } from "src/lib/validation/playlist.schemas";
import MenuIcon from "src/styles/icons/menu-thin.svg";
import { buildYoutubeWatchUrl } from "src/utils/youtubeVideoId";
import styles from "./ReleaseTrackRowMenu.module.css";

export type ReleaseTrackRowMenuProps = {
  trackTitle: string;
  className?: string | undefined;
  triggerClassName?: string | undefined;
  canAddToQueue: boolean;
  canUnqueue: boolean;
  isQueued: boolean;
  hasUserYoutubeOverride: boolean;
  hasDefaultYoutubeEmbed: boolean;
  youtubeVideoId?: string | null;
  onAddToQueue?: () => void;
  onRemoveFromQueue?: () => void;
  onEditYoutube?: () => void;
  playlistPickerMetadata?: AddPlaylistTrackBody;
  useMenuOverlayStack?: boolean;
  releaseHasQueueActions?: boolean;
  playlistSubmenuOpenOnHover?: boolean;
};

export type ReleaseTrackRowMenuViewProps = Omit<
  ReleaseTrackRowMenuProps,
  "playlistPickerMetadata"
> & {
  playlistSubmenu?: ReactNode;
  registerCloseMenu?: (closeMenu: () => void) => void;
};

export const ReleaseTrackRowMenuView = ({
  trackTitle,
  className,
  triggerClassName,
  canAddToQueue,
  canUnqueue,
  isQueued,
  hasUserYoutubeOverride,
  hasDefaultYoutubeEmbed,
  youtubeVideoId = null,
  onAddToQueue,
  onRemoveFromQueue,
  onEditYoutube,
  useMenuOverlayStack = true,
  releaseHasQueueActions = false,
  playlistSubmenu = null,
  registerCloseMenu,
}: ReleaseTrackRowMenuViewProps) => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    registerCloseMenu?.(closeMenu);
  }, [closeMenu, registerCloseMenu]);

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) {
      queueMicrotask(() => {
        triggerRef.current?.blur();
      });
    }
  }, []);

  const showAddToQueue = onAddToQueue !== undefined && canAddToQueue;
  const showRemoveFromQueue = onRemoveFromQueue !== undefined && canUnqueue;
  const showInQueueDisabled =
    isQueued && !canAddToQueue && !canUnqueue && releaseHasQueueActions;
  const showAddToQueueUnavailable =
    releaseHasQueueActions &&
    !canAddToQueue &&
    !isQueued &&
    !canUnqueue &&
    onAddToQueue === undefined;
  const showYoutube = onEditYoutube !== undefined;
  const youtubeWatchUrl = youtubeVideoId
    ? buildYoutubeWatchUrl(youtubeVideoId)
    : null;
  const showViewOnYoutube = youtubeWatchUrl != null;
  const showAddToPlaylist = playlistSubmenu !== null;
  const hasItems =
    showAddToQueue ||
    showRemoveFromQueue ||
    showInQueueDisabled ||
    showAddToQueueUnavailable ||
    showViewOnYoutube ||
    showYoutube ||
    showAddToPlaylist;

  if (!hasItems) {
    return null;
  }

  let youtubeLabel = "Add YouTube URL";

  if (hasUserYoutubeOverride) {
    youtubeLabel = "Edit YouTube URL";
  } else if (hasDefaultYoutubeEmbed) {
    youtubeLabel = "Use different video";
  }

  return (
    <div
      className={classNames(styles.menuRoot, className)}
      data-testid="fmdReleaseTrackRowMenu"
    >
      <Menu.Root open={isOpen} onOpenChange={handleOpenChange} modal={false}>
        <Menu.Trigger
          render={(props) => (
            <IconButton
              {...props}
              ref={(node) => {
                triggerRef.current = node;
                if (typeof props.ref === "function") {
                  props.ref(node);
                } else if (props.ref) {
                  props.ref.current = node;
                }
              }}
              variant="queue"
              className={classNames(styles.menuTrigger, triggerClassName, {
                [styles.menuTriggerQueued]: isQueued,
              })}
              iconClassName={styles.menuTriggerIcon}
              aria-label={`Actions for ${trackTitle}`}
              data-testid="fmdReleaseTrackRowMenuTrigger"
              onClick={(event) => {
                event.stopPropagation();
                props.onClick?.(event);
              }}
            >
              <MenuIcon />
            </IconButton>
          )}
        />
        <InlinePopoverMenu.Panel
          align="end"
          side="bottom"
          popupClassName={styles.menuPopup}
          testId="fmdReleaseTrackRowMenuPanel"
          useOverlayStack={useMenuOverlayStack}
        >
          <InlinePopoverMenu.List>
            {showAddToQueue ? (
              <InlinePopoverMenu.Item
                onClick={() => {
                  onAddToQueue();
                }}
              >
                Add to queue
              </InlinePopoverMenu.Item>
            ) : null}
            {showRemoveFromQueue ? (
              <InlinePopoverMenu.Item
                onClick={() => {
                  onRemoveFromQueue();
                }}
              >
                Remove from queue
              </InlinePopoverMenu.Item>
            ) : null}
            {showInQueueDisabled ? (
              <InlinePopoverMenu.Item disabled>In queue</InlinePopoverMenu.Item>
            ) : null}
            {showAddToQueueUnavailable ? (
              <InlinePopoverMenu.Item disabled>
                Add to queue
              </InlinePopoverMenu.Item>
            ) : null}
            {playlistSubmenu}
            {showViewOnYoutube ? (
              <Menu.LinkItem
                closeOnClick
                className={inlinePopoverMenuStyles.item}
                render={
                  <a
                    href={youtubeWatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={inlinePopoverMenuStyles.linkRow}
                  />
                }
              >
                View on YouTube
              </Menu.LinkItem>
            ) : null}
            {showYoutube ? (
              <InlinePopoverMenu.Item
                onClick={() => {
                  onEditYoutube();
                }}
              >
                {youtubeLabel}
              </InlinePopoverMenu.Item>
            ) : null}
          </InlinePopoverMenu.List>
        </InlinePopoverMenu.Panel>
      </Menu.Root>
    </div>
  );
};
