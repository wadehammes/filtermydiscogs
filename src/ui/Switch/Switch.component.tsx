import classNames from "classnames";
import type { ComponentPropsWithoutRef, Ref } from "react";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { validatedFieldClass } from "src/utils/validatedFieldClass";
import styles from "./Switch.module.css";

type SwitchProps = Omit<ComponentPropsWithoutRef<"input">, "type" | "role"> & {
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

export const Switch = ({
  className,
  ref,
  checked,
  "aria-checked": ariaChecked,
  ...props
}: SwitchProps) => (
  <input
    {...props}
    ref={ref}
    checked={checked}
    data-1p-ignore
    type="checkbox"
    role="switch"
    aria-checked={ariaChecked ?? checked ?? false}
    className={classNames(
      focusRingStyles.focusring,
      validatedFieldClass(styles.switch, className),
    )}
  />
);
