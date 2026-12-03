"use client";

import type { ReleaseModalProps } from "./ReleaseModal.types";
import { ReleaseModalContent } from "./ReleaseModalContent.component";

export type { ReleaseModalProps } from "./ReleaseModal.types";

export const ReleaseModal = (props: ReleaseModalProps) => (
  <ReleaseModalContent {...props} />
);
