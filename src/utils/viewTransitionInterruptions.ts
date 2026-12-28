import { someErrorInCauseChain } from "src/utils/errorCauseChain";
import {
  isBrowserSchedulerTerminationError,
  isReactDomRemoveChildMismatchError,
} from "src/utils/sentryThirdPartyIntegrationErrors";

const VIEW_TRANSITION_INTERRUPTION_MESSAGES = [
  "Transition was aborted because of invalid state",
  "View transition was skipped because document visibility state is hidden.",
  "Skipping view transition because document visibility state has become hidden.",
  "Skipping view transition because viewport size changed.",
  "Skipped ViewTransition due to another transition starting",
  "Old view transition aborted",
] as const;

const isViewTransitionInterruptionErrorFrame = (error: Error): boolean =>
  (error.name === "InvalidStateError" || error.name === "AbortError") &&
  VIEW_TRANSITION_INTERRUPTION_MESSAGES.some((prefix) =>
    error.message.startsWith(prefix),
  );

export const isViewTransitionInterruptionError = (error: unknown): boolean =>
  someErrorInCauseChain(error, isViewTransitionInterruptionErrorFrame);

const createSkippedViewTransition = (): ViewTransition => {
  const settled = Promise.resolve();

  return {
    finished: settled,
    ready: settled,
    updateCallbackDone: settled,
    skipTransition: () => undefined,
    types: new Set<string>(),
  };
};

const ignoreViewTransitionInterruption = (promise: Promise<unknown>) => {
  void promise.catch((error) => {
    if (!isViewTransitionInterruptionError(error)) {
      console.error(error);
    }
  });
};

let viewTransitionReportErrorFilterInstalled = false;

export const installViewTransitionRecoverableErrorFilter = (): void => {
  if (
    typeof globalThis.reportError !== "function" ||
    viewTransitionReportErrorFilterInstalled
  ) {
    return;
  }

  const originalReportError = globalThis.reportError.bind(globalThis);

  globalThis.reportError = (error: unknown) => {
    if (
      isViewTransitionInterruptionError(error) ||
      isBrowserSchedulerTerminationError(error) ||
      isReactDomRemoveChildMismatchError(error)
    ) {
      return;
    }

    originalReportError(error);
  };

  viewTransitionReportErrorFilterInstalled = true;
};

export const resetViewTransitionRecoverableErrorFilterForTests = (): void => {
  viewTransitionReportErrorFilterInstalled = false;
};

let viewTransitionDocumentGuardInstalled = false;
let originalDocumentStartViewTransition:
  | typeof Document.prototype.startViewTransition
  | undefined;

export const resetViewTransitionDocumentGuardForTests = (): void => {
  if (typeof document !== "undefined" && originalDocumentStartViewTransition) {
    document.startViewTransition = originalDocumentStartViewTransition;
  }

  originalDocumentStartViewTransition = undefined;
  viewTransitionDocumentGuardInstalled = false;
};

export const installViewTransitionDocumentGuard = (): void => {
  if (viewTransitionDocumentGuardInstalled || typeof document === "undefined") {
    return;
  }

  if (!document.startViewTransition) {
    return;
  }

  const startViewTransition = document.startViewTransition.bind(document) as (
    updateCallback: ViewTransitionUpdateCallback,
  ) => ViewTransition;

  originalDocumentStartViewTransition = document.startViewTransition;
  viewTransitionDocumentGuardInstalled = true;

  const guardedStartViewTransition = (
    updateCallback: ViewTransitionUpdateCallback,
  ) => {
    if (document.hidden) {
      updateCallback();
      return createSkippedViewTransition();
    }

    try {
      const transition = startViewTransition(updateCallback);

      ignoreViewTransitionInterruption(transition.ready);
      ignoreViewTransitionInterruption(transition.finished);
      ignoreViewTransitionInterruption(transition.updateCallbackDone);

      return transition;
    } catch (error) {
      if (isViewTransitionInterruptionError(error)) {
        updateCallback();
        return createSkippedViewTransition();
      }

      throw error;
    }
  };

  document.startViewTransition =
    guardedStartViewTransition as typeof document.startViewTransition;
};
