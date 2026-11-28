import classNames from "classnames";
import styles from "src/components/CollectionCommandPalette/CollectionCommandPalette.module.css";
import {
  formatCollectionCommandSetListRoleLabel,
  isCollectionCommandSetListRole,
  normalizeCollectionCommandSetListRole,
} from "src/utils/collectionCommandSetListRole";

type CollectionCommandSetListRolePillProps = {
  role: string;
};

const roleModifierClass = (role: string): string | undefined => {
  const key = normalizeCollectionCommandSetListRole(role);
  switch (key) {
    case "open":
      return styles.setListRoleOpener;
    case "ramp":
      return styles.setListRoleBuild;
    case "peak":
      return styles.setListRolePeak;
    case "pivot":
      return styles.setListRoleBridge;
    case "close":
      return styles.setListRoleCloser;
    default:
      return styles.setListRoleDefault;
  }
};

export const CollectionCommandSetListRolePill = ({
  role,
}: CollectionCommandSetListRolePillProps) => (
  <span
    className={classNames(
      "pill",
      styles.setListPreviewRolePill,
      roleModifierClass(role),
    )}
    {...(isCollectionCommandSetListRole(role)
      ? {}
      : { title: `Set role: ${role}` })}
  >
    {formatCollectionCommandSetListRoleLabel(role)}
  </span>
);
