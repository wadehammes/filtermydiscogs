import { isViewTransitionInterruptionError } from "src/utils/viewTransitionInterruptions";

let isThemeDomTransitionActive = false;
let pendingThemeDomUpdate: (() => void) | null = null;

const finishThemeDomTransition = () => {
  isThemeDomTransitionActive = false;

  if (!pendingThemeDomUpdate) {
    return;
  }

  const nextUpdate = pendingThemeDomUpdate;
  pendingThemeDomUpdate = null;
  runDomViewTransition(nextUpdate);
};

export const runDomViewTransition = (update: () => void): void => {
  if (typeof document === "undefined") {
    update();

    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();

    return;
  }

  if (!document.startViewTransition) {
    update();

    return;
  }

  if (isThemeDomTransitionActive) {
    pendingThemeDomUpdate = update;

    return;
  }

  isThemeDomTransitionActive = true;

  try {
    const transition = document.startViewTransition(() => {
      update();
    });

    void transition.finished.finally(() => {
      finishThemeDomTransition();
    });
  } catch (error) {
    isThemeDomTransitionActive = false;
    pendingThemeDomUpdate = null;

    if (isViewTransitionInterruptionError(error)) {
      update();

      return;
    }

    throw error;
  }
};
