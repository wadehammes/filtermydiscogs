import { afterEach, describe, expect, it } from "@jest/globals";
import {
  installViewTransitionDocumentGuard,
  installViewTransitionRecoverableErrorFilter,
  isViewTransitionInterruptionError,
  resetViewTransitionDocumentGuardForTests,
  resetViewTransitionRecoverableErrorFilterForTests,
} from "src/utils/viewTransitionInterruptions";

describe("viewTransitionInterruptions", () => {
  afterEach(() => {
    resetViewTransitionRecoverableErrorFilterForTests();
    resetViewTransitionDocumentGuardForTests();
  });

  it("matches hidden-document InvalidStateError messages", () => {
    const error = new DOMException(
      "Transition was aborted because of invalid state. Document hidden",
      "InvalidStateError",
    );

    expect(isViewTransitionInterruptionError(error)).toBe(true);
  });

  it("matches parallel theme transition AbortError messages", () => {
    const error = new DOMException(
      "Skipped ViewTransition due to another transition starting",
      "AbortError",
    );

    expect(isViewTransitionInterruptionError(error)).toBe(true);
  });

  it("matches wrapped interruption errors via cause", () => {
    const error = new Error("A ViewTransition could not start.", {
      cause: new DOMException(
        "Transition was aborted because of invalid state",
        "InvalidStateError",
      ),
    });

    expect(isViewTransitionInterruptionError(error)).toBe(true);
  });

  it("ignores unrelated errors", () => {
    expect(isViewTransitionInterruptionError(new Error("Network failed"))).toBe(
      false,
    );
  });

  it("when a view transition interruption is reported, does not forward to the original reportError", () => {
    const reported: unknown[] = [];
    const priorReportError =
      typeof globalThis.reportError === "function"
        ? globalThis.reportError.bind(globalThis)
        : (error: unknown) => {
            throw error;
          };

    globalThis.reportError = (error: unknown) => {
      reported.push(error);
    };

    installViewTransitionRecoverableErrorFilter();

    globalThis.reportError(
      new DOMException(
        "View transition was skipped because document visibility state is hidden.",
        "InvalidStateError",
      ),
    );

    expect(reported).toHaveLength(0);

    globalThis.reportError = priorReportError;
  });

  it("when scheduler termination is reported, does not forward to the original reportError", () => {
    const reported: unknown[] = [];
    const priorReportError =
      typeof globalThis.reportError === "function"
        ? globalThis.reportError.bind(globalThis)
        : (error: unknown) => {
            throw error;
          };

    globalThis.reportError = (error: unknown) => {
      reported.push(error);
    };

    installViewTransitionRecoverableErrorFilter();

    globalThis.reportError(
      new Error("callback `timer callback` was terminated"),
    );

    expect(reported).toHaveLength(0);

    globalThis.reportError = priorReportError;
  });

  it("when React DOM removeChild mismatch is reported, does not forward to the original reportError", () => {
    const reported: unknown[] = [];
    const priorReportError =
      typeof globalThis.reportError === "function"
        ? globalThis.reportError.bind(globalThis)
        : (error: unknown) => {
            throw error;
          };

    globalThis.reportError = (error: unknown) => {
      reported.push(error);
    };

    installViewTransitionRecoverableErrorFilter();

    globalThis.reportError(
      new DOMException(
        "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.",
        "NotFoundError",
      ),
    );

    expect(reported).toHaveLength(0);

    globalThis.reportError = priorReportError;
  });

  it("when an unrelated error is reported, forwards to the original reportError", () => {
    const reported: unknown[] = [];
    const priorReportError =
      typeof globalThis.reportError === "function"
        ? globalThis.reportError.bind(globalThis)
        : (error: unknown) => {
            throw error;
          };

    globalThis.reportError = (error: unknown) => {
      reported.push(error);
    };

    installViewTransitionRecoverableErrorFilter();

    const error = new Error("Unexpected layout failure");
    globalThis.reportError(error);

    expect(reported).toEqual([error]);

    globalThis.reportError = priorReportError;
  });

  it("when the document is hidden, runs the update callback without starting a transition", () => {
    let updateRuns = 0;
    const priorHidden = document.hidden;

    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });

    const priorStartViewTransition = document.startViewTransition;

    document.startViewTransition = jest.fn(() => {
      throw new Error("startViewTransition should not run when hidden");
    });

    installViewTransitionDocumentGuard();

    const transition = document.startViewTransition(() => {
      updateRuns += 1;
    });

    expect(updateRuns).toBe(1);
    expect(transition.finished).toBeDefined();

    document.startViewTransition = priorStartViewTransition;
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: priorHidden,
    });
  });

  it("when startViewTransition throws an interruption error, still runs the update callback", () => {
    let updateRuns = 0;
    const interruption = new DOMException(
      "Old view transition aborted",
      "AbortError",
    );

    const priorStartViewTransition = document.startViewTransition;

    document.startViewTransition = jest.fn(() => {
      throw interruption;
    }) as typeof document.startViewTransition;

    installViewTransitionDocumentGuard();

    document.startViewTransition(() => {
      updateRuns += 1;
    });

    expect(updateRuns).toBe(1);

    document.startViewTransition = priorStartViewTransition;
  });
});
