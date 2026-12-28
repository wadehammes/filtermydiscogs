import classNames from "classnames";
import type { ComponentPropsWithoutRef, Ref } from "react";
import { validatedFieldClass } from "src/utils/validatedFieldClass";
import styles from "./TextField.module.css";

type TextFieldProps = ComponentPropsWithoutRef<"input"> & {
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

export const TextField = ({ className, ref, ...props }: TextFieldProps) => (
  <input
    {...props}
    ref={ref}
    className={validatedFieldClass(styles.input, className)}
  />
);

type TextAreaProps = ComponentPropsWithoutRef<"textarea"> & {
  className?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

export const TextArea = ({ className, ref, ...props }: TextAreaProps) => (
  <textarea
    {...props}
    ref={ref}
    className={validatedFieldClass(styles.textarea, className)}
  />
);
