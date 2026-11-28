import { captureRouterTransitionStart } from "@sentry/nextjs";
import * as Sentry from "@sentry/react";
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

configureBrowserZod();
Sentry.init(buildSentryClientInitOptions());

runClientBootstrapAfterDeployNavigation();
installChunkLoadRecoveryReload();
installViewTransitionDocumentGuard();
installViewTransitionRecoverableErrorFilter();

export const onRouterTransitionStart = captureRouterTransitionStart;
