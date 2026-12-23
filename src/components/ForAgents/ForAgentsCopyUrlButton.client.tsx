"use client";

import classNames from "classnames";
import { useCallback, useState } from "react";
import Button from "src/components/Button/Button.component";
import copyButtonStyles from "src/styles/modules/copy-button.module.css";
import { copyToClipboard } from "src/utils/copyToClipboard";
import { toast } from "src/utils/toast";
import styles from "./ForAgents.module.css";

type ForAgentsCopyUrlButtonProps = {
  url: string;
};

export const ForAgentsCopyUrlButton = ({
  url,
}: ForAgentsCopyUrlButtonProps) => {
  const [isCopying, setIsCopying] = useState(false);

  const handleCopy = useCallback(async () => {
    setIsCopying(true);
    try {
      const success = await copyToClipboard(url);
      if (success) {
        toast.success("URL copied to clipboard");
      } else {
        toast.error("Failed to copy URL to clipboard");
      }
    } finally {
      setIsCopying(false);
    }
  }, [url]);

  return (
    <Button
      type="button"
      size="sm"
      variant="secondary"
      className={classNames(copyButtonStyles.surface, styles.copyButton)}
      disabled={isCopying}
      onClick={handleCopy}
    >
      Copy URL
    </Button>
  );
};
