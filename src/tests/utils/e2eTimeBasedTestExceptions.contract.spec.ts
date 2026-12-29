import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { E2E_TIME_BASED_TEST_EXCEPTIONS } from "../../../e2e/e2eTimeBasedTestExceptions.constants";

const e2eDir = path.resolve(__dirname, "../../../e2e");

const toE2eTimeoutLiteral = (ms: number) => `${ms / 1000}_000`;

const hasRegisteredTimeoutInSource = (
  source: string,
  specFile: string,
  configuredTimeoutMs: number,
) => {
  if (source.includes(toE2eTimeoutLiteral(configuredTimeoutMs))) {
    return true;
  }

  if (
    specFile === "a11y-axe-audit.spec.ts" &&
    source.includes("E2E_A11Y_ROUTE_AUDIT_TEST_TIMEOUT_MS")
  ) {
    return configuredTimeoutMs === 120_000;
  }

  return false;
};

describe("e2e time-based test exceptions registry", () => {
  it.each([...E2E_TIME_BASED_TEST_EXCEPTIONS])(
    "$specFile documents timeout $configuredTimeoutMs",
    ({ specFile, configuredTimeoutMs }) => {
      const specPath = path.join(e2eDir, specFile);
      expect(existsSync(specPath)).toBe(true);
      const source = readFileSync(specPath, "utf8");
      expect(
        hasRegisteredTimeoutInSource(source, specFile, configuredTimeoutMs),
      ).toBe(true);
    },
  );
});
