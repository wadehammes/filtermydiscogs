import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { AxeResults } from "axe-core";

type AxeCoreRun = (
  context?: Element | Document,
  options?: unknown,
) => Promise<AxeResults>;

const axeRun = jest.fn<AxeCoreRun>();

jest.mock("axe-core", () => ({
  __esModule: true,
  default: {
    run: (...args: Parameters<AxeCoreRun>) => axeRun(...args),
  },
}));

import { startAxeDevScanner } from "src/lib/axe/runAxeDevScanner.client";

const emptyAxeResults = (): AxeResults => ({
  violations: [],
  passes: [],
  incomplete: [],
  inapplicable: [],
  timestamp: "",
  url: "",
  testEngine: { name: "", version: "" },
  testRunner: { name: "" },
  testEnvironment: { userAgent: "", windowWidth: 0, windowHeight: 0 },
  toolOptions: {},
});

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

describe("startAxeDevScanner", () => {
  const originalRequestIdleCallback = globalThis.requestIdleCallback;

  beforeEach(() => {
    axeRun.mockReset();
    axeRun.mockResolvedValue(emptyAxeResults());
    globalThis.requestIdleCallback = jest.fn<
      (callback: IdleRequestCallback) => number
    >((callback) => {
      callback({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    });
  });

  afterEach(() => {
    globalThis.requestIdleCallback = originalRequestIdleCallback;
  });

  it("never runs axe.run concurrently when DOM mutations overlap slow scans", async () => {
    let concurrentRuns = 0;
    let maxConcurrentRuns = 0;

    axeRun.mockImplementation(async () => {
      concurrentRuns += 1;
      maxConcurrentRuns = Math.max(maxConcurrentRuns, concurrentRuns);
      await pause(40);
      concurrentRuns -= 1;
      return emptyAxeResults();
    });

    const stop = startAxeDevScanner(10);
    await pause(25);

    for (let burst = 0; burst < 4; burst += 1) {
      document.documentElement.setAttribute("data-axe-scan", String(burst));
      await pause(5);
      document.body.appendChild(document.createElement("div"));
      await pause(80);
    }

    expect(axeRun.mock.calls.length).toBeGreaterThan(1);
    expect(maxConcurrentRuns).toBe(1);
    stop();
  });
});
