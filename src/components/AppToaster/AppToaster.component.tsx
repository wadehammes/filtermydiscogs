"use client";

import { Toast } from "@base-ui/react/toast";
import classNames from "classnames";
import { BrowserOnly } from "src/components/BrowserOnly/BrowserOnly.component";
import { TOAST_VIEWPORT_LABEL } from "src/constants/accessibilityLabels.constants";
import type { FmdToastData } from "src/lib/toastManagers";
import { toastManager } from "src/lib/toastManagers";
import { CheckThinIcon } from "src/styles/icons/CheckThinIcon.component";
import XIcon from "src/styles/icons/x-thin.svg";
import styles from "./AppToaster.module.css";

const ToastViewportList = () => {
  const { toasts } = Toast.useToastManager<FmdToastData>();
  return (
    <Toast.Portal>
      <Toast.Viewport
        aria-label={TOAST_VIEWPORT_LABEL}
        className={styles.viewportBottomCenter}
      >
        {toasts.map((toastItem) => {
          const classNamesConfig = toastItem.data?.classNames;
          const toastIcon =
            toastItem.data?.icon ??
            (toastItem.type === "success" ? (
              <CheckThinIcon className={styles.successIcon} aria-hidden />
            ) : null);
          const toastLiveRole = toastItem.type === "error" ? "alert" : "status";
          return (
            <Toast.Root
              key={toastItem.id}
              toast={toastItem}
              role={toastLiveRole}
              aria-live={toastItem.type === "error" ? "assertive" : "polite"}
              className={classNames(
                styles.root,
                "fmd-toast",
                classNamesConfig?.toast,
              )}
            >
              {toastIcon ? (
                <div
                  className={classNames(styles.icon, classNamesConfig?.icon)}
                  data-icon=""
                >
                  {toastIcon}
                </div>
              ) : null}
              <Toast.Content
                className={classNames(
                  styles.content,
                  classNamesConfig?.content,
                )}
              >
                {toastItem.title ? (
                  <Toast.Title
                    className={classNames(
                      styles.title,
                      "fmd-toast-title",
                      classNamesConfig?.title,
                    )}
                  >
                    {toastItem.title}
                  </Toast.Title>
                ) : null}
                {toastItem.description ? (
                  <Toast.Description
                    className={classNames(
                      styles.description,
                      "fmd-toast-description",
                      classNamesConfig?.description,
                    )}
                    {...(typeof toastItem.description === "string"
                      ? {}
                      : {
                          render: <div />,
                        })}
                  >
                    {toastItem.description}
                  </Toast.Description>
                ) : null}
              </Toast.Content>
              {toastItem.data?.cancel != null ||
              toastItem.data?.action != null ? (
                <div className={styles.actions}>
                  {toastItem.data.cancel != null ? (
                    <div className={styles.cancelSlot} data-cancel="">
                      {toastItem.data.cancel}
                    </div>
                  ) : null}
                  {toastItem.data.action != null ? (
                    <div className={styles.actionSlot} data-button="">
                      {toastItem.data.action}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {toastItem.data?.headerAction != null ||
              toastItem.data?.showClose ? (
                <div className={styles.toastHeaderActions}>
                  {toastItem.data?.headerAction != null ? (
                    <div className={styles.toastHeaderActionSlot}>
                      {toastItem.data.headerAction}
                    </div>
                  ) : null}
                  {toastItem.data?.showClose ? (
                    <Toast.Close
                      className={classNames(
                        styles.toastHeaderButton,
                        classNamesConfig?.close,
                      )}
                      aria-label="Dismiss notification"
                    >
                      <XIcon
                        className={styles.toastHeaderButtonIcon}
                        aria-hidden
                      />
                    </Toast.Close>
                  ) : null}
                </div>
              ) : null}
              {toastItem.actionProps ? (
                <Toast.Action {...toastItem.actionProps} />
              ) : null}
            </Toast.Root>
          );
        })}
      </Toast.Viewport>
    </Toast.Portal>
  );
};

export const AppToaster = () => {
  return (
    <BrowserOnly>
      <Toast.Provider toastManager={toastManager} limit={3} timeout={5000}>
        <ToastViewportList />
      </Toast.Provider>
    </BrowserOnly>
  );
};
