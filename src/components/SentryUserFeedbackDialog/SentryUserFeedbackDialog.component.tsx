"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Attachment } from "@sentry/core";
import classNames from "classnames";
import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import Button from "src/components/Button/Button.component";
import {
  FormDialog,
  formDialogStyles,
} from "src/components/FormDialog/FormDialog.component";
import { SUBMIT_BUG_REPORT_NAV_LABEL } from "src/constants/sentryUserFeedback.constants";
import {
  SENTRY_USER_FEEDBACK_ADD_SCREENSHOT_LABEL,
  SENTRY_USER_FEEDBACK_CHOOSE_IMAGE_LABEL,
  SENTRY_USER_FEEDBACK_DIALOG_DESCRIPTION,
  SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH,
  SENTRY_USER_FEEDBACK_REMOVE_SCREENSHOT_LABEL,
  SENTRY_USER_FEEDBACK_UPLOAD_IMAGE_HINT,
  SENTRY_USER_FEEDBACK_UPLOAD_IMAGE_LABEL,
} from "src/constants/sentryUserFeedbackForm.constants";
import { useAuth } from "src/context/auth.context";
import { useUserContactQuery } from "src/hooks/queries/useUserContactQuery";
import { captureSentryFeedbackScreenshot } from "src/lib/sentry/captureSentryFeedbackScreenshot.client";
import { isSentryFeedbackScreenshotSupported } from "src/lib/sentry/isSentryFeedbackScreenshotSupported.client";
import { readSentryFeedbackScreenshotFile } from "src/lib/sentry/readSentryFeedbackScreenshotFile.client";
import { submitCollectionCommandUserReport } from "src/lib/sentry/submitCollectionCommandUserReport.client";
import { submitSentryUserFeedback } from "src/lib/sentry/submitSentryUserFeedback.client";
import type { CollectionCommandUserReportCategory } from "src/lib/validation/collectionCommandUserReport.schemas";
import type { CollectionCommandFeedbackBody } from "src/lib/validation/collectionCommandFeedback.schemas";
import {
  COLLECTION_COMMAND_USER_REPORT_DETAILS_MAX_LENGTH,
  type CollectionCommandSentryFeedbackFormInput,
  collectionCommandSentryFeedbackFormResolverSchema,
  parseCollectionCommandSentryFeedbackForm,
} from "src/lib/validation/collectionCommandUserReport.schemas";
import {
  type SentryUserFeedbackFormValues,
  sentryUserFeedbackFormSchema,
} from "src/lib/validation/sentryUserFeedback.schemas";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import modalFormFieldStyles from "src/styles/modules/modal-form-field.module.css";
import modalInputStyles from "src/styles/modules/modal-input.module.css";
import type { CollectionCommandSentryFeedbackContext } from "src/utils/buildCollectionCommandSentryFeedbackMessage";
import { COLLECTION_COMMAND_USER_REPORT_CATEGORY_OPTIONS } from "src/utils/collectionCommandUserReportLabels";
import { definedProps } from "src/utils/definedProps";
import {
  registerSentryUserFeedbackDialogOpen,
  type SentryUserFeedbackDialogOpenRequest,
} from "src/utils/sentryUserFeedbackDialogBridge";
import { validatedFieldClass } from "src/utils/validatedFieldClass";
import styles from "./SentryUserFeedbackDialog.module.css";

const SENTRY_USER_FEEDBACK_FORM_ID = "fmdSentryUserFeedbackForm";

type SentryUserFeedbackScreenshotSectionProps = {
  screenshotPreviewUrl: string | undefined;
  screenshotCaptureSupported: boolean;
  uploadFieldId: string;
  uploadInputRef: React.RefObject<HTMLInputElement | null>;
  onClearScreenshot: () => void;
  onAddScreenshot: () => void;
  onUploadChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

const SentryUserFeedbackScreenshotSection = ({
  screenshotPreviewUrl,
  screenshotCaptureSupported,
  uploadFieldId,
  uploadInputRef,
  onClearScreenshot,
  onAddScreenshot,
  onUploadChange,
}: SentryUserFeedbackScreenshotSectionProps) => {
  if (screenshotPreviewUrl) {
    return (
      <figure className={styles.screenshotPreview}>
        <Image
          alt="Screenshot preview"
          className={styles.screenshotImage}
          height={480}
          src={screenshotPreviewUrl}
          unoptimized
          width={640}
        />
        <figcaption>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onPress={onClearScreenshot}
          >
            {SENTRY_USER_FEEDBACK_REMOVE_SCREENSHOT_LABEL}
          </Button>
        </figcaption>
      </figure>
    );
  }

  if (screenshotCaptureSupported) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="md"
        onPress={onAddScreenshot}
      >
        {SENTRY_USER_FEEDBACK_ADD_SCREENSHOT_LABEL}
      </Button>
    );
  }

  return (
    <FormDialog.Field
      label={SENTRY_USER_FEEDBACK_UPLOAD_IMAGE_LABEL}
      htmlFor={uploadFieldId}
    >
      <div className={styles.fileUploadControl}>
        <input
          ref={uploadInputRef}
          accept="image/png,image/jpeg,image/webp"
          className={accessibilityStyles.visuallyHidden}
          data-1p-ignore
          id={uploadFieldId}
          type="file"
          onChange={onUploadChange}
        />
        <Button
          type="button"
          variant="secondary"
          size="md"
          onPress={() => {
            uploadInputRef.current?.click();
          }}
        >
          {SENTRY_USER_FEEDBACK_CHOOSE_IMAGE_LABEL}
        </Button>
        <p className={styles.fileUploadHint}>
          {SENTRY_USER_FEEDBACK_UPLOAD_IMAGE_HINT}
        </p>
      </div>
    </FormDialog.Field>
  );
};

export type SentryUserFeedbackDialogProps = {
  open: boolean;
  defaultName?: string;
  defaultEmail?: string;
  defaultMessage?: string;
  collectionCommandContext?: CollectionCommandSentryFeedbackContext;
  collectionCommandDefaultCategory?: CollectionCommandUserReportCategory;
  feedbackSourceTag?: string;
  onClose: () => void;
  onSubmitFeedback?: (
    values: SentryUserFeedbackFormValues,
    screenshot?: Attachment,
  ) => Promise<boolean>;
  onCaptureScreenshot?: () => Promise<Attachment | undefined>;
  screenshotCaptureSupported?: boolean;
};

export const SentryUserFeedbackDialog = ({
  open,
  defaultName = "",
  defaultEmail = "",
  defaultMessage = "",
  collectionCommandContext,
  collectionCommandDefaultCategory,
  feedbackSourceTag,
  onClose,
  onSubmitFeedback,
  onCaptureScreenshot = captureSentryFeedbackScreenshot,
  screenshotCaptureSupported = isSentryFeedbackScreenshotSupported(),
}: SentryUserFeedbackDialogProps) => {
  const isCollectionCommand = collectionCommandContext !== undefined;
  const categoryGroupId = useId();
  const commandPromptId = useId();
  const messageFieldId = useId();
  const detailsFieldId = useId();
  const nameFieldId = useId();
  const emailFieldId = useId();
  const uploadFieldId = useId();
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const [screenshotAttachment, setScreenshotAttachment] = useState<
    Attachment | undefined
  >(undefined);
  const [screenshotPreviewUrl, setScreenshotPreviewUrl] = useState<
    string | undefined
  >(undefined);
  const [screenshotError, setScreenshotError] = useState<string | undefined>(
    undefined,
  );
  const [isCapturingScreenshot, setIsCapturingScreenshot] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: defaultFormState,
  } = useForm<SentryUserFeedbackFormValues>({
    resolver: zodResolver(sentryUserFeedbackFormSchema),
    defaultValues: {
      message: defaultMessage,
      name: defaultName,
      email: defaultEmail,
    },
  });

  const {
    register: registerCollectionCommand,
    handleSubmit: handleSubmitCollectionCommand,
    reset: resetCollectionCommand,
    formState: collectionCommandFormState,
  } = useForm<CollectionCommandSentryFeedbackFormInput>({
    resolver: zodResolver(collectionCommandSentryFeedbackFormResolverSchema),
    defaultValues: {
      category: undefined,
      details: "",
      name: defaultName,
      email: defaultEmail,
    },
  });

  const formState = isCollectionCommand
    ? collectionCommandFormState
    : defaultFormState;

  const submitFeedback = useCallback(
    (values: SentryUserFeedbackFormValues, screenshot?: Attachment) => {
      if (onSubmitFeedback) {
        return onSubmitFeedback(values, screenshot);
      }

      return submitSentryUserFeedback(
        values,
        screenshot,
        definedProps({ feedbackSourceTag }),
      );
    },
    [feedbackSourceTag, onSubmitFeedback],
  );

  const clearScreenshot = useCallback(() => {
    setScreenshotAttachment(undefined);
    setScreenshotError(undefined);
    setScreenshotPreviewUrl((previousUrl) => {
      if (previousUrl) {
        URL.revokeObjectURL(previousUrl);
      }

      return undefined;
    });
    if (uploadInputRef.current) {
      uploadInputRef.current.value = "";
    }
  }, []);

  const applyScreenshotAttachment = (attachment: Attachment) => {
    clearScreenshot();
    setScreenshotAttachment(attachment);
    const bytes = Uint8Array.from(
      typeof attachment.data === "string"
        ? new TextEncoder().encode(attachment.data)
        : attachment.data,
    );
    const blob = new Blob([bytes], {
      type: attachment.contentType ?? "image/png",
    });
    setScreenshotPreviewUrl(URL.createObjectURL(blob));
  };

  useEffect(() => {
    if (open) {
      reset({
        message: defaultMessage,
        name: defaultName,
        email: defaultEmail,
      });
      resetCollectionCommand({
        category: collectionCommandDefaultCategory,
        details: "",
        name: defaultName,
        email: defaultEmail,
      });
      clearScreenshot();
    }
  }, [
    clearScreenshot,
    defaultMessage,
    defaultEmail,
    collectionCommandDefaultCategory,
    defaultName,
    open,
    reset,
    resetCollectionCommand,
  ]);

  useEffect(() => {
    return () => {
      if (screenshotPreviewUrl) {
        URL.revokeObjectURL(screenshotPreviewUrl);
      }
    };
  }, [screenshotPreviewUrl]);

  const handleAddScreenshot = async () => {
    setScreenshotError(undefined);
    setIsCapturingScreenshot(true);

    try {
      const attachment = await onCaptureScreenshot();
      if (attachment) {
        applyScreenshotAttachment(attachment);
      }
    } catch {
      setScreenshotError(
        "Could not capture a screenshot. Try uploading an image.",
      );
    } finally {
      setIsCapturingScreenshot(false);
    }
  };

  const handleUploadChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    setScreenshotError(undefined);

    if (!file) {
      return;
    }

    const result = await readSentryFeedbackScreenshotFile(file);
    if (!result.ok) {
      setScreenshotError(result.errorMessage);
      event.target.value = "";
      return;
    }

    applyScreenshotAttachment(result.attachment);
  };

  const dialogOpen = open && !isCapturingScreenshot;

  return (
    <FormDialog
      aboveBottomDrawer
      open={dialogOpen}
      onClose={onClose}
      testId="fmdSentryUserFeedbackDialog"
      title={SUBMIT_BUG_REPORT_NAV_LABEL}
      description={SENTRY_USER_FEEDBACK_DIALOG_DESCRIPTION}
      footer={
        <>
          <Button type="button" variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button
            disabled={isSubmittingReport}
            form={SENTRY_USER_FEEDBACK_FORM_ID}
            type="submit"
            variant="primary"
          >
            Send bug report
          </Button>
        </>
      }
    >
      <form
        id={SENTRY_USER_FEEDBACK_FORM_ID}
        className={styles.form}
        onSubmit={(event) => {
          if (isCollectionCommand && collectionCommandContext) {
            void handleSubmitCollectionCommand(async (values) => {
              setIsSubmittingReport(true);

              try {
                const parsed = parseCollectionCommandSentryFeedbackForm(values);

                const feedbackBody: CollectionCommandFeedbackBody = {
                  category: parsed.category,
                  prompt: collectionCommandContext.prompt.trim(),
                  mode: collectionCommandContext.feedbackMode,
                  outputSnapshot: collectionCommandContext.outputSnapshot,
                  ...definedProps({
                    details: parsed.details,
                    interpretError: collectionCommandContext.interpretError,
                    reportedPick: collectionCommandContext.reportedPick,
                  }),
                };

                const delivered = await submitCollectionCommandUserReport({
                  category: parsed.category,
                  ...definedProps({ details: parsed.details }),
                  name: parsed.name,
                  email: parsed.email,
                  context: collectionCommandContext,
                  feedbackBody,
                  ...definedProps({
                    screenshot: screenshotAttachment,
                  }),
                });

                if (delivered) {
                  onClose();
                }
              } finally {
                setIsSubmittingReport(false);
              }
            })(event);
            return;
          }

          void handleSubmit(async (values) => {
            setIsSubmittingReport(true);

            try {
              const delivered = await submitFeedback(
                values,
                screenshotAttachment,
              );

              if (delivered) {
                onClose();
              }
            } finally {
              setIsSubmittingReport(false);
            }
          })(event);
        }}
      >
        {isCollectionCommand && collectionCommandContext ? (
          <>
            {collectionCommandContext.prompt.trim().length > 0 ? (
              <FormDialog.Field label="Your command" htmlFor={commandPromptId}>
                <p className={styles.commandPrompt} id={commandPromptId}>
                  {collectionCommandContext.prompt.trim()}
                </p>
              </FormDialog.Field>
            ) : null}
            {collectionCommandContext.interpretError ? (
              <p className={styles.commandMeta} role="status">
                Interpret error: {collectionCommandContext.interpretError}
              </p>
            ) : null}
            {collectionCommandContext.preview ? (
              <p className={styles.commandMeta} role="status">
                Matches: {collectionCommandContext.preview.matchCount}
                {collectionCommandContext.preview.facts.length > 0
                  ? ` · ${collectionCommandContext.preview.facts.map((fact) => `${fact.label}: ${fact.value}`).join(" · ")}`
                  : ""}
              </p>
            ) : null}
            {collectionCommandContext.setListPreview ? (
              <p className={styles.commandMeta} role="status">
                Set: {collectionCommandContext.setListPreview.setTitle} (
                {collectionCommandContext.setListPreview.pickCount} picks)
              </p>
            ) : null}
            {collectionCommandContext.reportedPick ? (
              <p className={styles.commandMeta} role="status">
                Reported pick: #{collectionCommandContext.reportedPick.position}{" "}
                {collectionCommandContext.reportedPick.title
                  ? `· ${collectionCommandContext.reportedPick.title}`
                  : ""}
              </p>
            ) : null}
            <fieldset className={styles.categoryFieldset} id={categoryGroupId}>
              <legend
                className={classNames(
                  formDialogStyles.label,
                  styles.categoryLegend,
                )}
              >
                What went wrong?
              </legend>
              <ul className={styles.categoryList}>
                {COLLECTION_COMMAND_USER_REPORT_CATEGORY_OPTIONS.map(
                  (option) => {
                    const inputId = `${categoryGroupId}-${option.value}`;

                    return (
                      <li key={option.value}>
                        <label
                          className={formDialogStyles.checkboxLabel}
                          htmlFor={inputId}
                        >
                          <input
                            {...registerCollectionCommand("category")}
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
                  },
                )}
              </ul>
              {collectionCommandFormState.errors.category?.message ? (
                <p className={styles.fieldError} role="alert">
                  {collectionCommandFormState.errors.category.message}
                </p>
              ) : null}
            </fieldset>
            <FormDialog.Field
              label="Details (optional)"
              htmlFor={detailsFieldId}
            >
              <textarea
                {...registerCollectionCommand("details")}
                className={validatedFieldClass(
                  modalFormFieldStyles.textarea,
                  modalInputStyles.textarea,
                )}
                data-1p-ignore
                id={detailsFieldId}
                maxLength={COLLECTION_COMMAND_USER_REPORT_DETAILS_MAX_LENGTH}
                placeholder="Anything else we should know?"
                rows={3}
              />
            </FormDialog.Field>
          </>
        ) : (
          <FormDialog.Field label="What went wrong?" htmlFor={messageFieldId}>
            <textarea
              {...register("message")}
              aria-invalid={Boolean(defaultFormState.errors.message)}
              className={validatedFieldClass(
                modalFormFieldStyles.textarea,
                modalInputStyles.textarea,
              )}
              data-1p-ignore
              id={messageFieldId}
              maxLength={SENTRY_USER_FEEDBACK_MESSAGE_MAX_LENGTH}
              placeholder="Steps to reproduce, what you expected, and what happened instead"
              rows={4}
            />
            {defaultFormState.errors.message?.message ? (
              <p className={styles.fieldError} role="alert">
                {defaultFormState.errors.message.message}
              </p>
            ) : null}
          </FormDialog.Field>
        )}
        <div className={styles.screenshotSection}>
          <SentryUserFeedbackScreenshotSection
            onAddScreenshot={() => {
              void handleAddScreenshot();
            }}
            onClearScreenshot={clearScreenshot}
            onUploadChange={(event) => {
              void handleUploadChange(event);
            }}
            screenshotCaptureSupported={screenshotCaptureSupported}
            screenshotPreviewUrl={screenshotPreviewUrl}
            uploadFieldId={uploadFieldId}
            uploadInputRef={uploadInputRef}
          />
          {screenshotError ? (
            <p className={styles.fieldError} role="alert">
              {screenshotError}
            </p>
          ) : null}
        </div>
        <FormDialog.Field
          label="Discogs Username (optional)"
          htmlFor={nameFieldId}
        >
          <input
            {...(isCollectionCommand
              ? registerCollectionCommand("name")
              : register("name"))}
            className={validatedFieldClass(
              modalFormFieldStyles.input,
              modalInputStyles.field,
            )}
            data-1p-ignore
            id={nameFieldId}
            type="text"
            autoComplete="name"
          />
        </FormDialog.Field>
        <FormDialog.Field label="Email (optional)" htmlFor={emailFieldId}>
          <input
            {...(isCollectionCommand
              ? registerCollectionCommand("email")
              : register("email"))}
            aria-invalid={Boolean(formState.errors.email)}
            className={validatedFieldClass(
              modalFormFieldStyles.input,
              modalInputStyles.field,
            )}
            data-1p-ignore
            id={emailFieldId}
            type="email"
            autoComplete="email"
          />
          {formState.errors.email?.message ? (
            <p className={styles.fieldError} role="alert">
              {formState.errors.email.message}
            </p>
          ) : null}
        </FormDialog.Field>
      </form>
    </FormDialog>
  );
};

export const SentryUserFeedbackDialogHost = () => {
  const {
    state: { username, userId },
  } = useAuth();
  const { data: userContact } = useUserContactQuery({
    userId,
    enabled: userId != null,
  });
  const accountEmail = userContact?.email?.trim() ?? "";
  const [open, setOpen] = useState(false);
  const [defaultName, setDefaultName] = useState("");
  const [defaultEmail, setDefaultEmail] = useState("");
  const [dialogRequest, setDialogRequest] =
    useState<SentryUserFeedbackDialogOpenRequest>({});

  useEffect(() => {
    return registerSentryUserFeedbackDialogOpen((request) => {
      setDialogRequest(request);
      setDefaultName(username ?? "");
      setDefaultEmail(accountEmail);
      setOpen(true);
    });
  }, [accountEmail, username]);

  return (
    <SentryUserFeedbackDialog
      defaultEmail={defaultEmail}
      defaultName={defaultName}
      open={open}
      onClose={() => {
        setOpen(false);
        setDialogRequest({});
      }}
      {...definedProps({
        collectionCommandContext: dialogRequest.collectionCommandContext,
        collectionCommandDefaultCategory:
          dialogRequest.collectionCommandDefaultCategory,
        defaultMessage: dialogRequest.defaultMessage,
        feedbackSourceTag: dialogRequest.feedbackSourceTag,
      })}
    />
  );
};
