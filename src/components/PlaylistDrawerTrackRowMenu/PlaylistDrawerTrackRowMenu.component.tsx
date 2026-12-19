"use client";

import { Menu } from "@base-ui/react/menu";
import classNames from "classnames";
import { IconButton } from "src/components/IconButton/IconButton.component";
import { InlinePopoverMenu } from "src/components/InlinePopoverMenu/InlinePopoverMenu.component";
import { InlinePopoverMenuItemIcon } from "src/components/InlinePopoverMenu/InlinePopoverMenuItemIcon.component";
import { useInlinePopoverMenuClose } from "src/hooks/useInlinePopoverMenuClose.hook";
import EllipsisHorizontalIcon from "src/styles/icons/ellipsis-horizontal-thin.svg";
import MinusIcon from "src/styles/icons/minus-thin.svg";
import VideoIcon from "src/styles/icons/video-thin.svg";
import rowMenuStyles from "src/styles/modules/drawer-row-ellipsis-menu.module.css";

export interface PlaylistDrawerTrackRowMenuProps {
  trackLabel: string;
  hasSavedYoutubeId: boolean;
  onEditYoutube?: () => void;
  onRemove: () => void;
  isRemovePending?: boolean;
  triggerClassName?: string;
}

export const PlaylistDrawerTrackRowMenu = ({
  trackLabel,
  hasSavedYoutubeId,
  onEditYoutube,
  onRemove,
  isRemovePending = false,
  triggerClassName,
}: PlaylistDrawerTrackRowMenuProps) => {
  const { isOpen, runAction, setIsOpen } = useInlinePopoverMenuClose();
  const youtubeItemLabel = hasSavedYoutubeId
    ? "Edit YouTube URL"
    : "Add YouTube URL";

  return (
    <div
      className={rowMenuStyles.menuRoot}
      data-testid="fmdPlaylistDrawerTrackRowMenu"
    >
      <Menu.Root open={isOpen} onOpenChange={setIsOpen} modal={false}>
        <Menu.Trigger
          render={(props) => (
            <IconButton
              {...props}
              className={classNames(
                rowMenuStyles.menuTrigger,
                triggerClassName,
              )}
              iconClassName={rowMenuStyles.menuTriggerIcon}
              aria-label={`Actions for ${trackLabel}`}
              title="More actions"
              disabled={isRemovePending}
            >
              <EllipsisHorizontalIcon />
            </IconButton>
          )}
        />
        <InlinePopoverMenu.Panel
          align="end"
          popupClassName={rowMenuStyles.menuPopup}
          portaled
          useOverlayStack
          testId="fmdPlaylistDrawerTrackRowMenuPanel"
        >
          <InlinePopoverMenu.List>
            {onEditYoutube ? (
              <InlinePopoverMenu.Item
                onClick={() => {
                  runAction(onEditYoutube);
                }}
              >
                <InlinePopoverMenuItemIcon>
                  <VideoIcon />
                </InlinePopoverMenuItemIcon>
                <span>{youtubeItemLabel}</span>
              </InlinePopoverMenu.Item>
            ) : null}
            <InlinePopoverMenu.ItemDanger
              disabled={isRemovePending}
              onClick={() => {
                runAction(onRemove);
              }}
            >
              <InlinePopoverMenuItemIcon>
                <MinusIcon />
              </InlinePopoverMenuItemIcon>
              <span>Remove from playlist</span>
            </InlinePopoverMenu.ItemDanger>
          </InlinePopoverMenu.List>
        </InlinePopoverMenu.Panel>
      </Menu.Root>
    </div>
  );
};
