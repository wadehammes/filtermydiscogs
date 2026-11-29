import classNames from "classnames";
import type { FieldValues, Path, UseFormRegister } from "react-hook-form";
import { formDialogStyles } from "src/components/FormDialog/FormDialog.component";

export type FormDialogRadioCategoryOption = {
  label: string;
  value: string;
};

type FormDialogRadioCategoryFieldsetProps<TFieldValues extends FieldValues> = {
  categoryGroupId: string;
  errorClassName?: string;
  errorMessage?: string | undefined;
  fieldName: Path<TFieldValues>;
  fieldsetClassName?: string;
  legend: string;
  legendClassName?: string;
  listClassName?: string;
  options: readonly FormDialogRadioCategoryOption[];
  register: UseFormRegister<TFieldValues>;
};

export const FormDialogRadioCategoryFieldset = <
  TFieldValues extends FieldValues,
>({
  categoryGroupId,
  errorClassName,
  errorMessage,
  fieldName,
  fieldsetClassName,
  legend,
  legendClassName,
  listClassName,
  options,
  register,
}: FormDialogRadioCategoryFieldsetProps<TFieldValues>) => (
  <fieldset className={fieldsetClassName} id={categoryGroupId}>
    <legend className={classNames(formDialogStyles.label, legendClassName)}>
      {legend}
    </legend>
    <ul className={listClassName}>
      {options.map((option) => {
        const inputId = `${categoryGroupId}-${option.value}`;

        return (
          <li key={option.value}>
            <label className={formDialogStyles.checkboxLabel} htmlFor={inputId}>
              <input
                {...register(fieldName)}
                className={formDialogStyles.checkbox}
                data-1p-ignore
                id={inputId}
                type="radio"
                value={option.value}
              />
              <span>{option.label}</span>
            </label>
          </li>
        );
      })}
    </ul>
    {errorMessage ? (
      <p className={errorClassName} role="alert">
        {errorMessage}
      </p>
    ) : null}
  </fieldset>
);
