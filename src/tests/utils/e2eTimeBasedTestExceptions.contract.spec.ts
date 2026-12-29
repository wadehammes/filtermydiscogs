import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { E2E_TIME_BASED_TEST_EXCEPTIONS } from "../../../e2e/e2eTimeBasedTestExceptions.constants";

const e2eDir = path.resolve(__dirname, "../../../e2e");

const toE2eTimeoutLiteral = (ms: number) => `${ms / 1000}_000`;

describe("e2e time-based test exceptions registry", () => {
  it.each([...E2E_TIME_BASED_TEST_EXCEPTIONS])(
    "$specFile documents timeout $configuredTimeoutMs",
    ({ specFile, configuredTimeoutMs }) => {
      const specPath = path.join(e2eDir, specFile);
      expect(existsSync(specPath)).toBe(true);
      const source = readFileSync(specPath, "utf8");
      expect(source).toContain(toE2eTimeoutLiteral(configuredTimeoutMs));
    },
  );
});
