"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import classNames from "classnames";
import { useAtom } from "jotai";
import { useCallback, useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";
import { collectionCommandSetListPickReportRequestAtom } from "src/atoms/collectionCommandSetListPickReportUi.atoms";
import Button from "src/components/Button/Button.component";
import { CollectionCommandSetListPreviewPickRow } from "src/components/CollectionCommandPalette/CollectionCommandSetListPreviewPickRow.component";
import { FormDialog } from "src/components/FormDialog/FormDialog.component";
import formDialogPanelStyles from "src/components/FormDialog/FormDialog.module.css";
import { FormDialogRadioCategoryFieldset } from "src/components/FormDialog/FormDialogRadioCategoryFieldset.component";
import {
  COLLECTION_COMMAND_REPORT_PICK_LABEL,
  COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE,
} from "src/constants/collectionCommand.constants";
import { useFeedbackDialogContactDefaults } from "src/hooks/useFeedbackDialogContactDefaults.hook";
import { submitCollectionCommandSetListPickReport } from "src/lib/sentry/submitCollectionCommandSetListPickReport.client";
import {
  COLLECTION_COMMAND_SET_LIST_PICK_REPORT_NOTE_MAX_LENGTH,
  type CollectionCommandSetListPickReportFormInput,
  collectionCommandSetListPickReportFormResolverSchema,
  parseCollectionCommandSetListPickReportForm,
} from "src/lib/validation/collectionCommandSetListPickReport.schemas";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import modalFormFieldStyles from "src/styles/modules/modal-form-field.module.css";
import modalInputStyles from "src/styles/modules/modal-input.module.css";
import type { CollectionCommandSetListPickReportOpenRequest } from "src/utils/collectionCommandSetListPickReportDialogBridge";
import { registerCollectionCommandSetListPickReportDialogOpen } from "src/utils/collectionCommandSetListPickReportDialogBridge";
import { COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_OPTIONS } from "src/utils/collectionCommandSetListPickReportLabels";
import { definedProps } from "src/utils/definedProps";
import { validatedFieldClass } from "src/utils/validatedFieldClass";
import styles from "./CollectionCommandSetListPickReportDialog.module.css";

const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_FORM_ID =
  "fmdCollectionCommandSetListPickReportForm";

export type CollectionCommandSetListPickReportPanelOverlayProps = {
  request: CollectionCommandSetListPickReportOpenRequest;
  onClose: () => void;
  defaultName: string;
  defaultEmail: string;
};

export const CollectionCommandSetListPickReportPanelOverlay = ({
  request,
  onClose,
  defaultName,
  defaultEmail,
}: CollectionCommandSetListPickReportPanelOverlayProps) => {
  const categoryGroupId = useId();
  const noteFieldId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const { register, handleSubmit, formState } =
    useForm<CollectionCommandSetListPickReportFormInput>({
      resolver: zodResolver(
        collectionCommandSetListPickReportFormResolverSchema,
      ),
      defaultValues: {
        category: undefined,
        note: "",
      },
    });

  const handleDismiss = useCallback(() => {
    if (isSubmittingReport) {
      return;
    }

    onClose();
  }, [isSubmittingReport, onClose]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      handleDismiss();
    };

    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [handleDismiss]);

  return (
    <div
      className={styles.pickReportOverlay}
      data-testid="fmdCollectionCommandSetListPickReportDialog"
    >
      <button
        type="button"
        className={styles.pickReportBackdrop}
        aria-label="Dismiss report pick"
        onClick={handleDismiss}
      >
        <span className={accessibilityStyles.visuallyHidden}>
          Dismiss report pick
        </span>
      </button>
      <div
        aria-describedby={descriptionId}
        aria-labelledby={titleId}
        aria-modal="true"
        className={classNames(
          formDialogPanelStyles.panel,
          styles.pickReportPanel,
        )}
        role="dialog"
      >
        <div className={formDialogPanelStyles.content}>
          <header
            className={classNames(
              formDialogPanelStyles.header,
              styles.pickReportHeader,
            )}
          >
            <div className={formDialogPanelStyles.titleBar}>
              <h2 className={formDialogPanelStyles.title} id={titleId}>
                {COLLECTION_COMMAND_REPORT_PICK_LABEL}
              </h2>
            </div>
            <div className={styles.pickRow} id={descriptionId}>
              <CollectionCommandSetListPreviewPickRow
                coverClassName={styles.pickRowCover}
                metaClassName={styles.pickRowMeta}
                rationaleClassName={styles.pickRowRationale}
                roleAboveTitles
                row={request.row}
              />
            </div>
          </header>
          <div className={formDialogPanelStyles.body}>
            <form
              id={COLLECTION_COMMAND_SET_LIST_PICK_REPORT_FORM_ID}
              className={styles.form}
              onSubmit={handleSubmit(async (values) => {
                setIsSubmittingReport(true);

                try {
                  const parsed =
                    parseCollectionCommandSetListPickReportForm(values);

                  const delivered =
                    await submitCollectionCommandSetListPickReport({
                      category: parsed.category,
                      ...definedProps({ note: parsed.note }),
                      name: defaultName,
                      email: defaultEmail,
                      request,
                    });

                  if (delivered) {
                    onClose();
                  }
                } finally {
                  setIsSubmittingReport(false);
                }
              })}
            >
              <p className={styles.trainingNote}>
                {COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE}
              </p>
              <FormDialogRadioCategoryFieldset
                categoryGroupId={categoryGroupId}
                errorClassName={styles.fieldError}
                errorMessage={formState.errors.category?.message}
                fieldName="category"
                fieldsetClassName={styles.categoryFieldset}
                legend="What's wrong with this pick?"
                legendClassName={styles.categoryLegend}
                listClassName={styles.categoryList}
                options={
                  COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_OPTIONS
                }
                register={register}
              />
              <FormDialog.Field label="Note (optional)" htmlFor={noteFieldId}>
                <textarea
                  {...register("note")}
                  className={validatedFieldClass(
                    modalFormFieldStyles.textarea,
                    modalInputStyles.textarea,
                  )}
                  data-1p-ignore
                  id={noteFieldId}
                  maxLength={
                    COLLECTION_COMMAND_SET_LIST_PICK_REPORT_NOTE_MAX_LENGTH
                  }
                  placeholder="Anything else about this release?"
                  rows={3}
                />
              </FormDialog.Field>
            </form>
          </div>
          <footer className={formDialogPanelStyles.footer}>
            <Button type="button" variant="secondary" onPress={handleDismiss}>
              Cancel
            </Button>
            <Button
              disabled={isSubmittingReport}
              form={COLLECTION_COMMAND_SET_LIST_PICK_REPORT_FORM_ID}
              type="submit"
              variant="primary"
            >
              Send report
            </Button>
          </footer>
        </div>
      </div>
    </div>
  );
};

export const CollectionCommandSetListPickReportPanelHost = () => {
  const { defaultEmail, defaultName } = useFeedbackDialogContactDefaults();
  const [pickReportRequest, setPickReportRequest] = useAtom(
    collectionCommandSetListPickReportRequestAtom,
  );

  useEffect(() => {
    return registerCollectionCommandSetListPickReportDialogOpen((request) => {
      setPickReportRequest(request);
    });
  }, [setPickReportRequest]);

  const closePickReport = useCallback(() => {
    setPickReportRequest(null);
  }, [setPickReportRequest]);

  if (pickReportRequest === null) {
    return null;
  }

  return (
    <CollectionCommandSetListPickReportPanelOverlay
      key={`${pickReportRequest.row.releaseId}-${pickReportRequest.row.position}`}
      defaultEmail={defaultEmail}
      defaultName={defaultName}
      request={pickReportRequest}
      onClose={closePickReport}
    />
  );
};
