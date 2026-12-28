import styles from "./Spinner.module.css";

export interface SpinnerProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
  className?: string | undefined;
  "aria-label": string;
}

const spinnerSizeClass: Record<NonNullable<SpinnerProps["size"]>, string> = {
  xs: styles.xs,
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
  xl: styles.xl,
  "2xl": styles.twoXl,
  "3xl": styles.threeXl,
};

export const Spinner = ({
  size = "md",
  className,
  "aria-label": ariaLabel = "Loading",
  ...props
}: SpinnerProps) => {
  const sizeClass = spinnerSizeClass[size];
  const spinnerClasses = [styles.spinner, sizeClass, className]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={spinnerClasses}
      role="progressbar"
      aria-busy="true"
      aria-label={ariaLabel}
      {...props}
    />
  );
};
