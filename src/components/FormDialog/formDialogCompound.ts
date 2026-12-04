import {
  FormDialogCheckboxField,
  FormDialogField,
  FormDialogRoot,
} from "src/components/FormDialog/FormDialog.component";

export const FormDialog = Object.assign(FormDialogRoot, {
  Field: FormDialogField,
  CheckboxField: FormDialogCheckboxField,
});
