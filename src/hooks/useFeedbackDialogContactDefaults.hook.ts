"use client";

import { useAuth } from "src/context/auth.context";
import { useUserContactQuery } from "src/hooks/queries/useUserContactQuery";

export const useFeedbackDialogContactDefaults = () => {
  const {
    state: { username, userId },
  } = useAuth();
  const { data: userContact } = useUserContactQuery({
    userId,
    enabled: userId != null,
  });

  return {
    defaultEmail: userContact?.email?.trim() ?? "",
    defaultName: username ?? "",
  };
};
