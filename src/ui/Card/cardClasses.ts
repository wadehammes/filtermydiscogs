import classNames from "classnames";
import styles from "./Card.module.css";

export type CardVariant = "elevated" | "interactive";

export const cardClasses = (
  variant: CardVariant = "elevated",
  ...className: Array<string | undefined | false | null>
) => classNames(styles[variant], ...className);
