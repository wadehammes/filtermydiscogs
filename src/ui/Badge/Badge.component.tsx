import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { type BadgeVariant, badgeClasses } from "./badgeClasses";

type BadgeProps = ComponentPropsWithoutRef<"span"> & {
  children: ReactNode;
  className?: string;
  variant?: BadgeVariant;
};

export const Badge = ({
  children,
  className,
  variant = "default",
  ...props
}: BadgeProps) => (
  <span className={badgeClasses(variant, className)} {...props}>
    {children}
  </span>
);

Badge.displayName = "Badge";
