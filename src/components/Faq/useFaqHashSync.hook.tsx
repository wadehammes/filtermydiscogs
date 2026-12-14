"use client";

import { useCallback, useEffect, useState } from "react";
import { parseFaqEntryIdFromQuestionHash } from "src/utils/faqAnswer";
import { scrollToHash } from "src/utils/hashNavigation";

export const useFaqHashSync = () => {
  const [openEntryIds, setOpenEntryIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [hashHighlightEntryId, setHashHighlightEntryId] = useState<
    string | null
  >(null);

  const setEntryOpen = useCallback((entryId: string, open: boolean) => {
    setOpenEntryIds((current) => {
      const next = new Set(current);
      if (open) {
        next.add(entryId);
      } else {
        next.delete(entryId);
      }
      return next;
    });
  }, []);

  const syncFromWindowHash = useCallback(() => {
    const entryId = parseFaqEntryIdFromQuestionHash(window.location.hash);

    setHashHighlightEntryId(entryId);

    if (!entryId) {
      return;
    }

    setOpenEntryIds((current) => new Set([...current, entryId]));

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollToHash({
          hash: window.location.hash,
          behavior: "smooth",
        });
      });
    });
  }, []);

  useEffect(() => {
    syncFromWindowHash();

    window.addEventListener("hashchange", syncFromWindowHash);

    return () => {
      window.removeEventListener("hashchange", syncFromWindowHash);
    };
  }, [syncFromWindowHash]);

  return {
    hashHighlightEntryId,
    openEntryIds,
    setEntryOpen,
    syncFromWindowHash,
  };
};
