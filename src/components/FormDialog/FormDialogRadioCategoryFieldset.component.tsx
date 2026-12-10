import classNames from "classnames";
import type { FieldValues, Path, UseFormRegister } from "react-hook-form";
import formDialogStyles from "src/components/FormDialog/FormDialog.module.css";
import styles from "src/components/FormDialog/FormDialogRadioCategoryFieldset.module.css";

export type FormDialogRadioCategoryOption = {
  label: string;
  value: string;
};

type FormDialogRadioCategoryFieldsetProps<TFieldValues extends FieldValues> = {
  categoryGroupId: string;
  errorMessage?: string | undefined;
  fieldName: Path<TFieldValues>;
  legend: string;
  options: readonly FormDialogRadioCategoryOption[];
  register: UseFormRegister<TFieldValues>;
};

export const FormDialogRadioCategoryFieldset = <
  TFieldValues extends FieldValues,
>({
  categoryGroupId,
  errorMessage,
  fieldName,
  legend,
  options,
  register,
}: FormDialogRadioCategoryFieldsetProps<TFieldValues>) => (
  <fieldset className={styles.fieldset} id={categoryGroupId}>
    <legend className={classNames(formDialogStyles.label, styles.legend)}>
      {legend}
    </legend>
    <div className={styles.controlGroup}>
      <ul className={styles.list}>
        {options.map((option) => {
          const inputId = `${categoryGroupId}-${option.value}`;

          return (
            <li key={option.value}>
              <label className={styles.optionLabel} htmlFor={inputId}>
                <input
                  {...register(fieldName)}
                  className={styles.radio}
                  data-1p-ignore
                  id={inputId}
                  type="radio"
                  value={option.value}
                />
                <span className={styles.optionText}>{option.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {errorMessage ? (
        <p className={styles.fieldError} role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  </fieldset>
);
