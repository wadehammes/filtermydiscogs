import { describe, expect, it } from "@jest/globals";
import {
  buildE2eWebServerNodeOptions,
  isCloudAgentE2eRuntime,
  resolveE2eWorkerCount,
} from "../../../e2e/e2eWorkerCount";

describe("e2eWorkerCount", () => {
  it("uses four workers in CI by default when coverage is off", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: true,
        isCloudAgent: false,
        isE2eCoverage: false,
        cpuCount: 4,
      }),
    ).toBe(4);
  });

  it("uses two workers in CI by default when coverage is on", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: true,
        isCloudAgent: false,
        isE2eCoverage: true,
        cpuCount: 4,
      }),
    ).toBe(2);
  });

  it("honors E2E_CI_WORKERS in CI when the value is a positive number", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: true,
        isCloudAgent: false,
        isE2eCoverage: true,
        cpuCount: 4,
        ciWorkerCount: 2,
      }),
    ).toBe(2);
  });

  it("falls back to four CI workers when E2E_CI_WORKERS is invalid", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: true,
        isCloudAgent: false,
        isE2eCoverage: false,
        cpuCount: 4,
        ciWorkerCount: Number.NaN,
      }),
    ).toBe(4);
  });

  it("leaves Playwright's default worker count on a local non-cloud run", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: false,
        isCloudAgent: false,
        isE2eCoverage: false,
        cpuCount: 8,
      }),
    ).toBeUndefined();
  });

  it("uses four workers on a Cloud Agent VM with at least four CPUs", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: false,
        isCloudAgent: true,
        isE2eCoverage: false,
        cpuCount: 4,
      }),
    ).toBe(4);
  });

  it("caps Cloud Agent workers at the available CPU count", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: false,
        isCloudAgent: true,
        isE2eCoverage: false,
        cpuCount: 2,
      }),
    ).toBe(2);
  });

  it("honors E2E_WORKERS on a Cloud Agent VM", () => {
    expect(
      resolveE2eWorkerCount({
        isCi: false,
        isCloudAgent: true,
        isE2eCoverage: false,
        cpuCount: 4,
        cloudWorkerCount: 3,
      }),
    ).toBe(3);
  });

  it("detects a Cloud Agent runtime from CURSOR_AGENT", () => {
    expect(isCloudAgentE2eRuntime({ CURSOR_AGENT: "1" })).toBe(true);
  });

  it("detects a Cloud Agent runtime from CURSOR_AGENT_SOCKET when tmux drops CURSOR_AGENT", () => {
    expect(
      isCloudAgentE2eRuntime({
        CURSOR_AGENT_SOCKET: "/run/cursor/api.sock",
      }),
    ).toBe(true);
  });

  it("does not treat a local shell as a Cloud Agent runtime", () => {
    expect(isCloudAgentE2eRuntime({})).toBe(false);
  });

  it("builds empty webServer node options when coverage is off", () => {
    expect(
      buildE2eWebServerNodeOptions({
        isE2eCoverage: false,
        inspectPort: 9229,
      }),
    ).toBe("");
  });

  it("caps server heap and enables inspector when coverage is on", () => {
    expect(
      buildE2eWebServerNodeOptions({
        isE2eCoverage: true,
        inspectPort: 9229,
      }),
    ).toBe("--max-old-space-size=4096 --inspect=9229");
  });
});
