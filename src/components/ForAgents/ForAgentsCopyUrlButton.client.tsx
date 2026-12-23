"use client";

import { useCallback, useState } from "react";
import Button from "src/components/Button/Button.component";
import {
  FOR_AGENTS_COPY_ERROR_MESSAGE,
  FOR_AGENTS_COPY_SUCCESS_MESSAGE,
} from "src/constants/forAgents.constants";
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
        toast.success(FOR_AGENTS_COPY_SUCCESS_MESSAGE);
      } else {
        toast.error(FOR_AGENTS_COPY_ERROR_MESSAGE);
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
      className={styles.copyButton}
      disabled={isCopying}
      onClick={handleCopy}
    >
      Copy URL
    </Button>
  );
};
