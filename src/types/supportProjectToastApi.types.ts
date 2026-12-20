import type { SupportProjectToastContext } from "src/constants/supportProjectToast.constants";

export type SupportProjectToastApiFields = {
  showSupportProjectToast?: boolean;
  supportProjectToastContext?: SupportProjectToastContext;
};

export const toSupportProjectToastApiFields = (
  result: SupportProjectToastApiFields,
): SupportProjectToastApiFields => {
  if (result.showSupportProjectToast !== true) {
    return {};
  }

  return result.supportProjectToastContext != null
    ? {
        showSupportProjectToast: true,
        supportProjectToastContext: result.supportProjectToastContext,
      }
    : { showSupportProjectToast: true };
};
