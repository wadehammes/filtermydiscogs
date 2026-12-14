import { captureRouterTransitionStart } from "@sentry/nextjs";
import * as Sentry from "@sentry/react";
import { resolveAxeDevEnabled } from "src/lib/axe/resolveAxeDevEnabled";
import { buildSentryClientInitOptions } from "src/lib/sentry/buildSentryClientInitOptions.client";
import { configureBrowserZod } from "src/lib/validation/configureBrowserZod.client";
import {
  installChunkLoadRecoveryReload,
  runClientBootstrapAfterDeployNavigation,
} from "src/utils/deployRefreshRecovery";
import {
  installViewTransitionDocumentGuard,
  installViewTransitionRecoverableErrorFilter,
} from "src/utils/viewTransitionInterruptions";

const AXE_DEV_DEBOUNCE_MS = 1000;

configureBrowserZod();
Sentry.init(buildSentryClientInitOptions());

runClientBootstrapAfterDeployNavigation();
installChunkLoadRecoveryReload();
installViewTransitionDocumentGuard();
installViewTransitionRecoverableErrorFilter();

if (resolveAxeDevEnabled()) {
  void import("src/lib/axe/runAxeDevScanner.client").then(
    ({ startAxeDevScanner }) => {
      startAxeDevScanner(AXE_DEV_DEBOUNCE_MS);
    },
  );
}

export const onRouterTransitionStart = captureRouterTransitionStart;
