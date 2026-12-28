"use client";

import classNames from "classnames";
import { type ChangeEvent, useId } from "react";
import { useCrateDrawerContext } from "src/components/CrateDrawer/useCrateDrawerContext.hook";
import { PublicLinkShareControlsView } from "src/components/ShareControls/PublicLinkShareControlsView.component";
import copyButtonStyles from "src/styles/modules/copy-button.module.css";
import { Button } from "src/ui/Button/Button.component";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { definedProps } from "src/utils/definedProps";
import styles from "./CrateShareControls.module.css";

interface CrateShareControlsProps {
  variant: "footer" | "menu";
  className?: string;
  onAfterCopy?: () => void;
}

export const CrateShareControls = ({
  variant,
  className,
  onAfterCopy,
}: CrateShareControlsProps) => {
  const {
    activeCrateId,
    handleCopyLink,
    handleSetCratePublic,
    isDeletingCrate,
    isPublic,
    isUpdatingCrate,
  } = useCrateDrawerContext();

  const shareSwitchId = useId();
  const shareLabelId = useId();
  const shareDescriptionId = useId();
  const isBusy = isUpdatingCrate || isDeletingCrate;
  const isDisabled = isBusy || !activeCrateId;
  const shareDescription = isPublic
    ? "Anyone with the link can view this crate."
    : "Only you can view this crate.";
  const copyLabel = "Copy link";

  const handleCopyPress = () => {
    void handleCopyLink();
    onAfterCopy?.();
  };

  const handlePublicChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleSetCratePublic(event.target.checked);
  };

  const copyButton =
    variant === "menu" ? (
      <button
        type="button"
        className={classNames(
          copyButtonStyles.menuAction,
          styles.inlineCopyButton,
        )}
        disabled={isDisabled}
        onClick={handleCopyPress}
      >
        {copyLabel}
      </button>
    ) : (
      <Button
        variant="secondary"
        size="sm"
        className={classNames(
          copyButtonStyles.surface,
          styles.inlineCopyButton,
        )}
        onPress={handleCopyPress}
        disabled={isDisabled}
      >
        {copyLabel}
      </Button>
    );

  const shareSwitch = (
    <input
      data-1p-ignore
      id={shareSwitchId}
      type="checkbox"
      role="switch"
      className={classNames(focusRingStyles.focusring, styles.shareSwitch)}
      checked={isPublic}
      aria-checked={isPublic}
      disabled={isDisabled}
      aria-labelledby={`${shareLabelId} ${shareDescriptionId}`}
      onChange={handlePublicChange}
    />
  );

  return (
    <PublicLinkShareControlsView
      {...definedProps({ className })}
      copyControl={isPublic ? copyButton : null}
      shareDescription={shareDescription}
      shareDescriptionId={shareDescriptionId}
      shareLabelId={shareLabelId}
      shareSwitch={shareSwitch}
      shareSwitchId={shareSwitchId}
      testId="fmdCrateShareControls"
      variant={variant}
    />
  );
};
