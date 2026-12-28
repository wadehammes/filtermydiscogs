"use client";

import { useId } from "react";
import type { DuplicateGroup } from "src/types/dashboard.types";
import { ModalToolbar } from "src/ui/ModalToolbar/ModalToolbar.component";
import { ScrollModal } from "src/ui/ScrollModal/ScrollModal.component";
import type { DashboardDrilldownTarget } from "src/utils/dashboardDrilldownFilters";
import { definedProps } from "src/utils/definedProps";
import styles from "./DuplicatesDetailModal.module.css";
import { DuplicatesList } from "./DuplicatesList.component";

interface DuplicatesDetailModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  duplicateGroups: DuplicateGroup[];
  onClose: () => void;
  onDrilldown?: (target: DashboardDrilldownTarget) => void;
  onReleaseClick?: (instanceId: string) => void;
}

export const DuplicatesDetailModal = ({
  isOpen,
  title,
  description,
  duplicateGroups,
  onClose,
  onDrilldown,
  onReleaseClick,
}: DuplicatesDetailModalProps) => {
  const titleId = useId();
  const descriptionId = useId();

  return (
    <ScrollModal
      ariaDescribedBy={descriptionId}
      ariaLabelledBy={titleId}
      isOpen={isOpen}
      onClose={onClose}
      testId="fmdDuplicatesDetailModal"
      header={
        <>
          <ModalToolbar onClose={onClose} title={title} titleId={titleId} />
          <p className={styles.description} id={descriptionId}>
            {description}
          </p>
        </>
      }
    >
      <DuplicatesList
        duplicateGroups={duplicateGroups}
        {...definedProps({ onDrilldown, onReleaseClick })}
      />
    </ScrollModal>
  );
};
