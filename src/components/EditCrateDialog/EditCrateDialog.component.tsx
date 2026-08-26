import { useCallback, useEffect, useId } from "react";
import { useForm } from "react-hook-form";
import Button from "src/components/Button/Button.component";
import { useCrateDrawerContext } from "src/components/CrateDrawer/useCrateDrawerContext.hook";
import { FormDialog } from "src/components/FormDialog/formDialogCompound";
import {
  type EditCrateNameFormValues,
  editCrateNameFormSchema,
} from "src/lib/validation/crate.schemas";
import { zodFormResolver } from "src/lib/validation/zodFormResolver";
import modalInputStyles from "src/styles/modules/modal-input.module.css";
import { validatedFieldClass } from "src/utils/validatedFieldClass";
import styles from "./EditCrateDialog.module.css";

export const EditCrateDialog = () => {
  const {
    canDelete,
    crateName,
    handleDeleteCrate,
    handlePackedEnabledToggle,
    handleSaveCrateName,
    isDefaultCrate,
    isDeletingCrate,
    isUpdatingCrate,
    packedEnabled,
    setShowEditCrateDialog,
    showEditCrateDialog,
  } = useCrateDrawerContext();

  const titleId = useId();
  const isBusy = isUpdatingCrate || isDeletingCrate;

  const { register, handleSubmit, reset, watch } =
    useForm<EditCrateNameFormValues>({
      resolver: zodFormResolver(editCrateNameFormSchema),
      defaultValues: {
        name: crateName,
        deleteConfirm: "",
      },
    });

  const nameValue = watch("name");
  const deleteConfirmValue = watch("deleteConfirm");

  useEffect(() => {
    if (showEditCrateDialog) {
      reset({
        name: crateName,
        deleteConfirm: "",
      });
    }
  }, [crateName, reset, showEditCrateDialog]);

  const onClose = useCallback(() => {
    setShowEditCrateDialog(false);
  }, [setShowEditCrateDialog]);

  const handleClose = useCallback(() => {
    if (!isBusy) {
      onClose();
    }
  }, [isBusy, onClose]);

  const handleSaveName = handleSubmit(async ({ name }) => {
    if (name === crateName.trim()) {
      onClose();
      return;
    }

    await handleSaveCrateName(name);
  });

  const trimmedNameValue = nameValue.trim();
  const isSaveDisabled =
    !trimmedNameValue || trimmedNameValue === crateName.trim() || isBusy;
  const isDeleteConfirmMatch =
    deleteConfirmValue.trim() === crateName.trim() &&
    crateName.trim().length > 0;

  return (
    <FormDialog
      open={showEditCrateDialog}
      onClose={handleClose}
      testId="fmdEditCrateDialog"
      titleId={titleId}
      panelWidth="md"
      backdropVariant="modal"
      title="Edit Crate"
      headerAddon={
        isDefaultCrate ? (
          <span className={styles.defaultBadge}>Default</span>
        ) : null
      }
      footer={
        <Button
          type="button"
          variant="secondary"
          size="md"
          onPress={handleClose}
          disabled={isBusy}
        >
          Close
        </Button>
      }
    >
      <form
        className={styles.section}
        aria-labelledby={titleId}
        onSubmit={handleSaveName}
      >
        <FormDialog.Field label="Crate name" htmlFor={`${titleId}-name-input`}>
          <input
            id={`${titleId}-name-input`}
            type="text"
            className={validatedFieldClass(
              styles.input,
              modalInputStyles.field,
            )}
            disabled={isBusy}
            {...register("name")}
            data-1p-ignore
          />
        </FormDialog.Field>
        <div className={styles.sectionActions}>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSaveDisabled}
          >
            {isUpdatingCrate ? "Saving..." : "Save name"}
          </Button>
        </div>
      </form>

      <section
        className={styles.section}
        aria-labelledby={`${titleId}-packed-setting`}
      >
        <h3 id={`${titleId}-packed-setting`} className={styles.sectionTitle}>
          Gig packing checklist
        </h3>
        <p className={styles.settingDescription}>
          Mark each album as packed once it&apos;s in the bag for your gig. Turn
          this off to hide the checklist in this crate. Your packed marks stay
          saved.
        </p>
        <FormDialog.CheckboxField
          label="Show gig packing checklist"
          checked={packedEnabled}
          onChange={() => void handlePackedEnabledToggle()}
          disabled={isBusy}
        />
      </section>

      {canDelete ? (
        <section
          className={styles.dangerSection}
          aria-labelledby={`${titleId}-delete`}
        >
          <h3 id={`${titleId}-delete`} className={styles.sectionTitle}>
            Delete crate
          </h3>
          <p className={styles.dangerDescription}>
            This permanently removes the crate and all releases in it. Type{" "}
            <span className={styles.crateNameHighlight}>{crateName}</span> to
            confirm.
          </p>
          <FormDialog.Field
            label="Confirm crate name"
            htmlFor={`${titleId}-delete-input`}
          >
            <input
              id={`${titleId}-delete-input`}
              type="text"
              className={validatedFieldClass(
                styles.input,
                modalInputStyles.field,
              )}
              autoComplete="off"
              disabled={isBusy}
              {...register("deleteConfirm")}
              data-1p-ignore
            />
          </FormDialog.Field>
          <div className={styles.sectionActions}>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onPress={handleDeleteCrate}
              disabled={!isDeleteConfirmMatch || isBusy}
            >
              {isDeletingCrate ? "Deleting..." : "Delete crate"}
            </Button>
          </div>
        </section>
      ) : null}
    </FormDialog>
  );
};
