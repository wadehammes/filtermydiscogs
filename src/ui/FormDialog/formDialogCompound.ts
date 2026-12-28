import {
  FormDialogCheckboxField,
  FormDialogField,
  FormDialogRoot,
} from "src/ui/FormDialog/FormDialog.component";

export const FormDialog = Object.assign(FormDialogRoot, {
  Field: FormDialogField,
  CheckboxField: FormDialogCheckboxField,
});
