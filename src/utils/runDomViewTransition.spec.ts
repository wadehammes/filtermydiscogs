import { afterEach, describe, expect, it } from "@jest/globals";
import { runDomViewTransition } from "./runDomViewTransition";

describe("runDomViewTransition", () => {
  afterEach(() => {
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      writable: true,
      value: undefined,
    });
  });

  it("queues a second update until the first view transition finishes", async () => {
    let resolveFinished: (() => void) | undefined;
    const finished = new Promise<void>((resolve) => {
      resolveFinished = resolve;
    });
    const startViewTransition = jest.fn(
      (updateCallback: ViewTransitionUpdateCallback) => {
        updateCallback();

        return {
          finished,
          ready: finished,
          updateCallbackDone: finished,
          skipTransition: () => undefined,
          types: new Set<string>(),
        };
      },
    );

    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: startViewTransition,
    });

    const first = jest.fn();
    const second = jest.fn();

    runDomViewTransition(first);
    runDomViewTransition(second);

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();

    resolveFinished?.();
    await finished;

    expect(second).toHaveBeenCalledTimes(1);
  });

  it("runs the update callback immediately when startViewTransition is missing", () => {
    const original = document.startViewTransition;
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: undefined,
    });

    const update = jest.fn();
    runDomViewTransition(update);

    expect(update).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: original,
    });
  });
});
