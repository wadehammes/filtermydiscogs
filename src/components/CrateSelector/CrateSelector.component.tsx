import classNames from "classnames";
import { useCallback, useMemo, useState } from "react";
import { CreateCrateDialog } from "src/components/CreateCrateDialog/CreateCrateDialog.component";
import { useCrate } from "src/context/crate.context";
import type { CreateCrateFormValues } from "src/lib/validation/crate.schemas";
import PlusIcon from "src/styles/icons/plus-thin.svg";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { IconButton } from "src/ui/IconButton/IconButton.component";
import Select from "src/ui/Select/Select.component";
import { Spinner } from "src/ui/Spinner/Spinner.component";
import { sortByDisplayName } from "src/utils/compareByDisplayName";
import styles from "./CrateSelector.module.css";

interface CrateSelectorProps {
  allowCreate?: boolean;
  className?: string;
  onNavigate?: (crateId: string) => void;
}

export const CrateSelector = ({
  allowCreate = true,
  className,
  onNavigate,
}: CrateSelectorProps) => {
  const {
    crates,
    activeCrateId,
    selectCrate,
    createCrate,
    isLoading,
    isUpdatingCrate,
    isCreatingCrate,
  } = useCrate();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const handleCrateChange = useCallback(
    (value: string | string[]) => {
      if (typeof value === "string") {
        if (onNavigate) {
          onNavigate(value);
          return;
        }

        selectCrate(value);
      }
    },
    [onNavigate, selectCrate],
  );

  const handleCreateCrate = useCallback(
    async ({ name }: CreateCrateFormValues) => {
      try {
        await createCrate(name);
        setIsCreateDialogOpen(false);
      } catch {}
    },
    [createCrate],
  );

  const options = useMemo(
    () =>
      sortByDisplayName(crates, (crate) => crate.name).map((crate) => {
        const releaseCount = crate.releaseCount ?? 0;
        return {
          value: crate.id,
          label: `${crate.name} (${releaseCount})`,
          isDefault: crate.is_default,
        };
      }),
    [crates],
  );

  if (isLoading) {
    return (
      <div
        className={classNames(styles.container, className)}
        data-testid="fmdCrateSelector"
      >
        <div className={styles.loading}>
          <Spinner size="sm" aria-label="Loading crates" />
          <span>Loading crates...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        className={classNames(styles.container, className)}
        data-testid="fmdCrateSelector"
      >
        <Select
          label="Select crate"
          options={options}
          value={activeCrateId || ""}
          onChange={handleCrateChange}
          placeholder="Select a crate"
          className={classNames(styles.select)}
        />
        {allowCreate ? (
          <div className={styles.actions}>
            <IconButton
              variant="plus"
              className={classNames(
                focusRingStyles.focusring,
                styles.newCrateButton,
              )}
              iconClassName={styles.newCrateIcon}
              onClick={() => {
                setIsCreateDialogOpen(true);
              }}
              disabled={isUpdatingCrate || isCreatingCrate}
              aria-label="New Crate"
            >
              <PlusIcon />
            </IconButton>
          </div>
        ) : null}
      </div>
      <CreateCrateDialog
        isOpen={isCreateDialogOpen}
        isSubmitting={isCreatingCrate}
        title="New crate"
        description="Create a crate to organize releases from your collection."
        showSetAsDefault={false}
        submitLabel="Create"
        onClose={() => {
          setIsCreateDialogOpen(false);
        }}
        onCreate={handleCreateCrate}
      />
    </>
  );
};
