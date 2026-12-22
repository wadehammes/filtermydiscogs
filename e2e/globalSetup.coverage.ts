import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import {
  E2E_COVERAGE_BROWSER_DIR,
  E2E_COVERAGE_SERVER_DIR,
  isE2eCoverageEnabled,
} from "./e2eCoverage.constants";

const globalSetup = (): void => {
  if (!isE2eCoverageEnabled()) {
    return;
  }

  for (const relativeDir of [E2E_COVERAGE_BROWSER_DIR, "coverage/e2e"]) {
    const absoluteDir = path.resolve(relativeDir);
    rmSync(absoluteDir, { recursive: true, force: true });
    mkdirSync(absoluteDir, { recursive: true });
  }

  mkdirSync(path.resolve(E2E_COVERAGE_SERVER_DIR), { recursive: true });
};

export default globalSetup;
