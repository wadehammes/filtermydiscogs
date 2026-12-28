import classNames from "classnames";
import styles from "./Notice.module.css";

export type NoticeVariant = "info" | "warning" | "destructive";

export const noticeClasses = (
  variant: NoticeVariant,
  ...className: Array<string | undefined | false | null>
) => classNames(styles.notice, styles[variant], ...className);

export const noticeMessageClasses = (
  variant: NoticeVariant,
  ...className: Array<string | undefined | false | null>
) =>
  classNames(
    styles.message,
    {
      [styles.messageDestructive]: variant === "destructive",
      [styles.messageInfo]: variant === "info",
      [styles.messageWarning]: variant === "warning",
    },
    ...className,
  );

export const noticeActionButtonClass = (variant: "info" | "warning") =>
  classNames(styles.actionButton, styles[variant]);
