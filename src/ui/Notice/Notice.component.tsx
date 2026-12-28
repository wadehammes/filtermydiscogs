import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./Notice.module.css";
import {
  type NoticeVariant,
  noticeClasses,
  noticeMessageClasses,
} from "./noticeClasses";

type NoticeProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  children: ReactNode;
  variant: NoticeVariant;
  actions?: ReactNode;
  messageId?: string;
  role?: "alert" | "status";
};

export const Notice = ({
  actions,
  children,
  className,
  messageId,
  role,
  variant,
  ...props
}: NoticeProps) => {
  const resolvedRole = role ?? (variant === "destructive" ? "alert" : "status");

  return (
    <div
      className={noticeClasses(variant, className)}
      role={resolvedRole}
      {...props}
    >
      <p id={messageId} className={noticeMessageClasses(variant)}>
        {children}
      </p>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
};

Notice.displayName = "Notice";
