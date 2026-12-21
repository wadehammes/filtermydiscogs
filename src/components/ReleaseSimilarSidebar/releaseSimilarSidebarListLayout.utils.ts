import classNames from "classnames";
import styles from "./ReleaseSimilarSidebar.module.css";

export const releaseSimilarSidebarListClassName = (
  variant: "aside" | "inline",
) =>
  classNames(styles.releasesList, {
    [styles.releasesListInline]: variant === "inline",
    [styles.releasesListAside]: variant !== "inline",
  });
