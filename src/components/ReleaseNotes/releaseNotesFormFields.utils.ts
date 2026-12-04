import type { DiscogsCollectionField } from "src/types";

export const getNoteFieldLabelId = (fieldId: number) =>
  `note-field-label-${fieldId}`;

export const CONDITION_NOT_SET_VALUE = "";

export type ReleaseNotesTextFieldSaveStatus = "idle" | "pending" | "saved";

export const getReleaseNotesTextFieldError = (
  errors: Record<string, { message?: unknown } | undefined>,
  fieldKey: string,
): { message?: string } | undefined => {
  const message = errors[fieldKey]?.message;

  if (typeof message === "string") {
    return { message };
  }

  return undefined;
};

export const getConditionSelectOptions = (field: DiscogsCollectionField) => {
  return [
    { value: CONDITION_NOT_SET_VALUE, label: "Not set" },
    ...(field.options ?? []).map((option) => ({
      value: option,
      label: option,
    })),
  ];
};
