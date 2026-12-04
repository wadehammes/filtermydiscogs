"use client";

import type { ComponentProps } from "react";
import { ScrollModal } from "src/components/ScrollModal/ScrollModal.component";

export type WorkspaceOverlayScrollModalProps = Omit<
  ComponentProps<typeof ScrollModal>,
  | "aboveBottomDrawer"
  | "aboveCollectionCommandPalette"
  | "abovePlaybackDock"
  | "escapeStackingContext"
>;

export const WorkspaceOverlayScrollModal = (
  props: WorkspaceOverlayScrollModalProps,
) => <ScrollModal {...props} abovePlaybackDock />;
