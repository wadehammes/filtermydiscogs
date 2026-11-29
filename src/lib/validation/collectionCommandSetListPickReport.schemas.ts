import { definedProps } from "src/utils/definedProps";
import { z } from "zod";

export const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES = [
  "pick_wrong_role",
  "pick_should_not_include",
  "pick_wrong_fit",
  "pick_other",
] as const;

export type CollectionCommandSetListPickReportCategory =
  (typeof COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES)[number];

export const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_NOTE_MAX_LENGTH = 240;

export const collectionCommandSetListPickReportFormInputSchema = z.object({
  category: z
    .union([
      z.enum(COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES),
      z.literal(""),
      z.null(),
    ])
    .optional(),
  note: z.string().max(COLLECTION_COMMAND_SET_LIST_PICK_REPORT_NOTE_MAX_LENGTH),
});

export type CollectionCommandSetListPickReportFormInput = z.infer<
  typeof collectionCommandSetListPickReportFormInputSchema
>;

export const collectionCommandSetListPickReportFormResolverSchema =
  collectionCommandSetListPickReportFormInputSchema.refine(
    (
      values,
    ): values is CollectionCommandSetListPickReportFormInput & {
      category: CollectionCommandSetListPickReportCategory;
    } =>
      values.category !== undefined &&
      values.category !== "" &&
      values.category !== null,
    { message: "Choose an option", path: ["category"] },
  );

export type CollectionCommandSetListPickReportFormValues = {
  category: CollectionCommandSetListPickReportCategory;
  note?: string;
};

export const parseCollectionCommandSetListPickReportForm = (
  input: CollectionCommandSetListPickReportFormInput,
): CollectionCommandSetListPickReportFormValues => {
  const parsed =
    collectionCommandSetListPickReportFormResolverSchema.parse(input);

  return definedProps({
    category: parsed.category,
    note: parsed.note.trim() || undefined,
  });
};
