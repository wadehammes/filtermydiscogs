import { describe, expect, it, jest } from "@jest/globals";
import {
  armDeployRefreshRecoverySession,
  runClientBootstrapAfterDeployNavigation,
  shouldSkipDomViewTransitionForDeployRecovery,
} from "src/utils/deployRefreshRecovery";
import { runDomViewTransition } from "./runDomViewTransition";

describe("runDomViewTransition", () => {
  it("runs the update callback without starting a view transition after deploy refresh", () => {
    const startViewTransition = jest.fn();
    Object.defineProperty(document, "startViewTransition", {
      configurable: true,
      value: startViewTransition,
    });

    armDeployRefreshRecoverySession();
    runClientBootstrapAfterDeployNavigation();
    expect(shouldSkipDomViewTransitionForDeployRecovery()).toBe(true);

    const update = jest.fn();
    runDomViewTransition(update);

    expect(update).toHaveBeenCalledTimes(1);
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(shouldSkipDomViewTransitionForDeployRecovery()).toBe(false);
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
