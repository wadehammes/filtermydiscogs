"use client";

import { useAuth } from "src/context/auth.context";
import { useUserContactQuery } from "src/hooks/queries/useUserContactQuery";

export const useContactFormDefaults = () => {
  const {
    state: { username, userId },
  } = useAuth();
  const { data: userContact } = useUserContactQuery({
    userId,
    enabled: userId != null,
  });

  const savedEmail = userContact?.email?.trim() ?? "";
  const pendingEmail = userContact?.pendingEmail?.trim() ?? "";

  return {
    defaultEmail: pendingEmail || savedEmail,
    defaultName: username ?? "",
  };
};
