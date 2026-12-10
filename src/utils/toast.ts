import type { ReactNode } from "react";
import { type FmdToastClassNames, toastManager } from "src/lib/toastManagers";

export interface ToastOptions {
  id?: string;
  description?: ReactNode;
  duration?: number;
  action?: ReactNode;
  cancel?: ReactNode;
  headerAction?: ReactNode;
  icon?: ReactNode;
  showClose?: boolean;
  onClose?: () => void;
  classNames?: FmdToastClassNames;
}

const toTimeout = (duration?: number): number | undefined => {
  if (duration === undefined) {
    return undefined;
  }

  if (duration === Number.POSITIVE_INFINITY) {
    return 0;
  }

  return duration;
};

const addToast = (
  title: ReactNode,
  type: string | undefined,
  options: ToastOptions = {},
) => {
  return toastManager.add({
    id: options.id,
    title,
    description: options.description,
    type,
    timeout: toTimeout(options.duration),
    ...(options.onClose !== undefined ? { onClose: options.onClose } : {}),
    data: {
      ...(options.icon !== undefined ? { icon: options.icon } : {}),
      ...(options.action !== undefined ? { action: options.action } : {}),
      ...(options.cancel !== undefined ? { cancel: options.cancel } : {}),
      ...(options.headerAction !== undefined
        ? { headerAction: options.headerAction }
        : {}),
      ...(options.showClose !== undefined
        ? { showClose: options.showClose }
        : {}),
      ...(options.classNames !== undefined
        ? { classNames: options.classNames }
        : {}),
    },
  });
};

const dismiss = (id?: string) => {
  toastManager.close(id);
};

export const toast = Object.assign(
  (title: ReactNode, options: ToastOptions = {}) =>
    addToast(title, undefined, options),
  {
    success: (title: ReactNode, options: ToastOptions = {}) =>
      addToast(title, "success", options),
    error: (title: ReactNode, options: ToastOptions = {}) =>
      addToast(title, "error", options),
    loading: (title: ReactNode, options: ToastOptions = {}) =>
      addToast(title, "loading", options),
    dismiss,
  },
);
