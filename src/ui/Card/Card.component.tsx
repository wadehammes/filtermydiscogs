import type { ComponentPropsWithoutRef } from "react";
import { type CardVariant, cardClasses } from "./cardClasses";

type CardProps = ComponentPropsWithoutRef<"div"> & {
  variant?: CardVariant;
};

export const Card = ({
  children,
  className,
  variant = "elevated",
  ...props
}: CardProps) => {
  return (
    <div className={cardClasses(variant, className)} {...props}>
      {children}
    </div>
  );
};

Card.displayName = "Card";
