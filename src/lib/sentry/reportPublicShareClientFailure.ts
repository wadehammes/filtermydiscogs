"use client";

import { reportTaggedAppError } from "src/lib/sentry/reportTaggedAppError.client";
import { sentryUserVisibleTag } from "src/lib/sentry/sentryUserVisibleTag";

export type PublicShareClientSurface = "public_playlist" | "public_crate";

export type PublicShareClientOperation =
  "background_enrich" | "record_play" | "record_view";

export const reportPublicShareClientFailure = (
  surface: PublicShareClientSurface,
  operation: PublicShareClientOperation,
  error: unknown,
  extra?: Record<string, unknown>,
) => {
  reportTaggedAppError(
    {
      "public_share.surface": surface,
      "public_share.operation": operation,
      ...sentryUserVisibleTag(false),
    },
    error,
    {
      gateHttpStatusFromError: true,
      ...(extra ? { extra } : {}),
    },
  );
};
