import {
  CONTACT_FORM_CATEGORY_VALUES,
  CONTACT_FORM_DISCOGS_USERNAME_REQUIRED_MESSAGE,
  CONTACT_FORM_MESSAGE_MAX_LENGTH,
  CONTACT_FORM_NAME_MAX_LENGTH,
} from "src/constants/contactForm.constants";
import { trimmedUserEmailSchema } from "src/lib/validation/email.schemas";
import { z } from "zod";

export const publicContactFormBodySchema = z.object({
  category: z.enum(CONTACT_FORM_CATEGORY_VALUES),
  name: z
    .string()
    .trim()
    .min(1, { message: CONTACT_FORM_DISCOGS_USERNAME_REQUIRED_MESSAGE })
    .max(CONTACT_FORM_NAME_MAX_LENGTH),
  email: trimmedUserEmailSchema,
  message: z
    .string()
    .trim()
    .min(1, { message: "Message is required" })
    .max(CONTACT_FORM_MESSAGE_MAX_LENGTH),
});

export type PublicContactFormBody = z.infer<typeof publicContactFormBodySchema>;

export const contactFormFieldInputSchema = z.object({
  category: z
    .union([z.enum(CONTACT_FORM_CATEGORY_VALUES), z.literal(""), z.null()])
    .optional(),
  name: z.string().max(CONTACT_FORM_NAME_MAX_LENGTH),
  email: z.union([trimmedUserEmailSchema, z.literal("")]),
  message: z.string().max(CONTACT_FORM_MESSAGE_MAX_LENGTH),
});

export type ContactFormFieldInput = z.infer<typeof contactFormFieldInputSchema>;

export const contactFormResolverSchema = contactFormFieldInputSchema
  .refine(
    (
      values,
    ): values is ContactFormFieldInput & {
      category: (typeof CONTACT_FORM_CATEGORY_VALUES)[number];
    } =>
      values.category !== undefined &&
      values.category !== "" &&
      values.category !== null,
    { message: "Choose a topic", path: ["category"] },
  )
  .refine((values) => values.name.trim().length > 0, {
    message: CONTACT_FORM_DISCOGS_USERNAME_REQUIRED_MESSAGE,
    path: ["name"],
  })
  .refine((values) => values.email.trim().length > 0, {
    message: "Email is required",
    path: ["email"],
  })
  .refine((values) => trimmedUserEmailSchema.safeParse(values.email).success, {
    message: "email must be a valid email address",
    path: ["email"],
  })
  .refine((values) => values.message.trim().length > 0, {
    message: "Message is required",
    path: ["message"],
  });

export const parseContactFormFieldInput = (
  input: ContactFormFieldInput,
): PublicContactFormBody => {
  const parsed = contactFormResolverSchema.parse(input);

  return publicContactFormBodySchema.parse({
    category: parsed.category,
    name: parsed.name.trim(),
    email: parsed.email.trim(),
    message: parsed.message.trim(),
  });
};
