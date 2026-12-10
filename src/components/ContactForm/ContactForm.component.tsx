"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import classNames from "classnames";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { api } from "src/api/urls";
import Button from "src/components/Button/Button.component";
import { FormDialogRadioCategoryFieldset } from "src/components/FormDialog/FormDialogRadioCategoryFieldset.component";
import { FormDialog } from "src/components/FormDialog/formDialogCompound";
import {
  CONTACT_FORM_CATEGORY_OPTIONS,
  CONTACT_FORM_DISCOGS_USERNAME_LABEL,
  CONTACT_FORM_MESSAGE_MAX_LENGTH,
  CONTACT_FORM_MESSAGE_PLACEHOLDER,
  CONTACT_FORM_NAME_MAX_LENGTH,
  CONTACT_FORM_SUBMIT_LABEL,
  CONTACT_FORM_SUBMIT_LOADING_LABEL,
  CONTACT_FORM_SUCCESS_TOAST_MESSAGE,
} from "src/constants/contactForm.constants";
import { useAuth } from "src/context/auth.context";
import { useContactFormDefaults } from "src/hooks/useContactFormDefaults.hook";
import {
  type ContactFormFieldInput,
  contactFormResolverSchema,
  parseContactFormFieldInput,
} from "src/lib/validation/contactForm.schemas";
import modalFormFieldStyles from "src/styles/modules/modal-form-field.module.css";
import modalInputStyles from "src/styles/modules/modal-input.module.css";
import { toast } from "src/utils/toast";
import { validatedFieldClass } from "src/utils/validatedFieldClass";
import styles from "./ContactForm.module.css";

export type ContactFormProps = {
  className?: string;
};

export const ContactForm = ({ className }: ContactFormProps) => {
  const formId = useId();
  const categoryGroupId = useId();
  const usernameFieldId = useId();
  const emailFieldId = useId();
  const messageFieldId = useId();
  const {
    state: { userId },
  } = useAuth();
  const isSignedIn = userId != null;
  const { defaultEmail, defaultName: defaultDiscogsUsername } =
    useContactFormDefaults();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, reset, formState } =
    useForm<ContactFormFieldInput>({
      resolver: zodResolver(contactFormResolverSchema),
      defaultValues: {
        category: undefined,
        name: "",
        email: "",
        message: "",
      },
    });

  useEffect(() => {
    reset((current) => ({
      category: current.category,
      name: defaultDiscogsUsername || current.name,
      email: defaultEmail || current.email,
      message: current.message,
    }));
  }, [defaultDiscogsUsername, defaultEmail, reset]);

  return (
    <form
      id={formId}
      className={classNames(styles.form, className)}
      data-testid="fmdContactForm"
      onSubmit={handleSubmit(async (values) => {
        setIsSubmitting(true);

        try {
          await api.submitPublicContactForm(parseContactFormFieldInput(values));
          toast.success(CONTACT_FORM_SUCCESS_TOAST_MESSAGE);
          reset({
            category: undefined,
            name: defaultDiscogsUsername,
            email: defaultEmail,
            message: "",
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Could not send message";
          toast.error(message);
        } finally {
          setIsSubmitting(false);
        }
      })}
    >
      <FormDialogRadioCategoryFieldset
        categoryGroupId={categoryGroupId}
        errorMessage={formState.errors.category?.message}
        fieldName="category"
        legend="Topic"
        options={CONTACT_FORM_CATEGORY_OPTIONS}
        register={register}
      />

      <FormDialog.Field
        label={CONTACT_FORM_DISCOGS_USERNAME_LABEL}
        htmlFor={usernameFieldId}
      >
        <input
          {...register("name")}
          autoComplete="username"
          className={validatedFieldClass(
            modalFormFieldStyles.input,
            modalInputStyles.field,
          )}
          data-1p-ignore
          disabled={
            isSubmitting || (isSignedIn && defaultDiscogsUsername !== "")
          }
          id={usernameFieldId}
          maxLength={CONTACT_FORM_NAME_MAX_LENGTH}
          readOnly={isSignedIn && defaultDiscogsUsername !== ""}
          type="text"
        />
        {formState.errors.name?.message ? (
          <p className={styles.fieldError} role="alert">
            {formState.errors.name.message}
          </p>
        ) : null}
      </FormDialog.Field>

      <FormDialog.Field label="Email" htmlFor={emailFieldId}>
        <input
          {...register("email")}
          autoComplete="email"
          className={validatedFieldClass(
            modalFormFieldStyles.input,
            modalInputStyles.field,
            styles.emailInput,
          )}
          data-1p-ignore
          disabled={isSubmitting}
          id={emailFieldId}
          inputMode="email"
          type="email"
        />
        {formState.errors.email?.message ? (
          <p className={styles.fieldError} role="alert">
            {formState.errors.email.message}
          </p>
        ) : null}
      </FormDialog.Field>

      <FormDialog.Field label="Message" htmlFor={messageFieldId}>
        <textarea
          {...register("message")}
          className={validatedFieldClass(
            modalFormFieldStyles.textarea,
            modalInputStyles.textarea,
          )}
          data-1p-ignore
          disabled={isSubmitting}
          id={messageFieldId}
          maxLength={CONTACT_FORM_MESSAGE_MAX_LENGTH}
          placeholder={CONTACT_FORM_MESSAGE_PLACEHOLDER}
          rows={6}
        />
        {formState.errors.message?.message ? (
          <p className={styles.fieldError} role="alert">
            {formState.errors.message.message}
          </p>
        ) : null}
      </FormDialog.Field>

      <div className={styles.submitRow}>
        <Button
          disabled={isSubmitting}
          isLoading={isSubmitting}
          loadingText={CONTACT_FORM_SUBMIT_LOADING_LABEL}
          type="submit"
          variant="primary"
        >
          {CONTACT_FORM_SUBMIT_LABEL}
        </Button>
      </div>
    </form>
  );
};
