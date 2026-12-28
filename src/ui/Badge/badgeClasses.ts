import classNames from "classnames";
import styles from "./Badge.module.css";

export type BadgeVariant = "default" | "muted" | "syntax";

export const badgeClasses = (
  variant: BadgeVariant = "default",
  ...className: Array<string | undefined | false | null>
) => classNames(styles.badge, styles[variant], ...className);
