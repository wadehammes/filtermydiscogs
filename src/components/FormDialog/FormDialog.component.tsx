"use client";

import { Dialog } from "@base-ui/react/dialog";
import classNames from "classnames";
import type { ComponentPropsWithoutRef, ReactNode, Ref } from "react";
import { useId } from "react";
import { AppDialog } from "src/components/AppDialog/AppDialog.component";
import {
  Checkbox,
  type CheckboxProps,
} from "src/components/Checkbox/Checkbox.component";
import { definedProps } from "src/utils/definedProps";
import styles from "./FormDialog.module.css";

type AppDialogProps = ComponentPropsWithoutRef<typeof AppDialog>;

export type FormDialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  headerAddon?: ReactNode;
  testId?: string;
  titleId?: string;
  descriptionId?: string;
  titleClassName?: string;
  headerClassName?: string;
  descriptionClassName?: string;
  contentClassName?: string;
  panelClassName?: string;
  panelWidth?: "sm" | "md";
  backdropVariant?: AppDialogProps["backdropVariant"];
  aboveBottomDrawer?: boolean;
  aboveCollectionCommandPalette?: boolean;
};

const FormDialogRoot = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  headerAddon,
  testId,
  titleId: titleIdProp,
  descriptionId: descriptionIdProp,
  titleClassName,
  headerClassName,
  descriptionClassName,
  contentClassName,
  panelClassName,
  panelWidth = "sm",
  backdropVariant,
  aboveBottomDrawer = false,
  aboveCollectionCommandPalette = false,
}: FormDialogProps) => {
  const generatedTitleId = useId();
  const generatedDescriptionId = useId();
  const titleId = titleIdProp ?? generatedTitleId;
  const descriptionId = descriptionIdProp ?? generatedDescriptionId;

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      panelClassName={classNames(
        styles.panel,
        {
          [styles.panelMd]: panelWidth === "md",
        },
        panelClassName,
      )}
      aboveBottomDrawer={aboveBottomDrawer}
      aboveCollectionCommandPalette={aboveCollectionCommandPalette}
      {...definedProps({
        testId,
        backdropVariant,
        ariaLabelledBy: titleId,
        ariaDescribedBy: description ? descriptionId : undefined,
      })}
    >
      <div className={classNames(styles.content, contentClassName)}>
        <header className={classNames(styles.header, headerClassName)}>
          <div className={styles.titleBar}>
            {headerAddon ? (
              <div className={styles.titleRow}>
                <Dialog.Title
                  id={titleId}
                  className={classNames(styles.title, titleClassName)}
                >
                  {title}
                </Dialog.Title>
                {headerAddon}
              </div>
            ) : (
              <Dialog.Title
                id={titleId}
                className={classNames(styles.title, titleClassName)}
              >
                {title}
              </Dialog.Title>
            )}
          </div>
          {description != null ? (
            <Dialog.Description
              id={descriptionId}
              className={classNames(styles.description, descriptionClassName)}
            >
              {description}
            </Dialog.Description>
          ) : null}
        </header>
        {children ? <div className={styles.body}>{children}</div> : null}
        {footer ? <footer className={styles.footer}>{footer}</footer> : null}
      </div>
    </AppDialog>
  );
};

type FormDialogFieldProps = {
  label: ReactNode;
  htmlFor: string;
  children: ReactNode;
  className?: string;
};

const FormDialogField = ({
  label,
  htmlFor,
  children,
  className,
}: FormDialogFieldProps) => (
  <div className={classNames(styles.field, className)}>
    <label className={styles.label} htmlFor={htmlFor}>
      {label}
    </label>
    {children}
  </div>
);

type FormDialogCheckboxFieldProps = {
  label: ReactNode;
  className?: string;
  ref?: Ref<HTMLInputElement>;
} & Omit<CheckboxProps, "inputRef">;

const FormDialogCheckboxField = ({
  label,
  className,
  ref: inputRef,
  id: idProp,
  ...checkboxProps
}: FormDialogCheckboxFieldProps) => {
  const generatedId = useId();
  const checkboxId = idProp ?? generatedId;

  return (
    <label
      className={classNames(styles.checkboxLabel, className)}
      htmlFor={checkboxId}
    >
      <Checkbox
        {...checkboxProps}
        data-1p-ignore
        id={checkboxId}
        {...definedProps({ inputRef })}
      />
      <span>{label}</span>
    </label>
  );
};

export const FormDialog = Object.assign(FormDialogRoot, {
  Field: FormDialogField,
  CheckboxField: FormDialogCheckboxField,
});

export { styles as formDialogStyles };
