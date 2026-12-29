import { spawnSync } from "node:child_process";
import { CDPClient } from "monocart-coverage-reports";
import {
  E2E_COVERAGE_DEV_CDP_PORT,
  E2E_COVERAGE_START_CDP_PORT,
  isE2eCoverageEnabled,
} from "./e2eCoverage.constants";

const flushServerCoverageOnPort = async (port: number): Promise<boolean> => {
  try {
    const client = await CDPClient({ port, timeout: 3000 });

    if (!client) {
      return false;
    }

    try {
      await client.writeCoverage();
      return true;
    } finally {
      await client.close();
    }
  } catch {
    return false;
  }
};

const flushServerCoverage = async (): Promise<void> => {
  if (await flushServerCoverageOnPort(E2E_COVERAGE_START_CDP_PORT)) {
    return;
  }

  if (await flushServerCoverageOnPort(E2E_COVERAGE_DEV_CDP_PORT)) {
    return;
  }

  throw new Error(
    "E2E coverage: could not flush Next.js server coverage over the inspector port",
  );
};

const generateCoverageReport = (): void => {
  const result = spawnSync(
    process.execPath,
    ["--max-old-space-size=12288", "scripts/generate-e2e-coverage.mjs"],
    {
      cwd: process.cwd(),
      stdio: "inherit",
    },
  );

  if (result.status !== 0) {
    throw new Error("E2E coverage: failed to generate coverage/e2e/lcov.info");
  }
};

const globalTeardown = async (): Promise<void> => {
  if (!isE2eCoverageEnabled()) {
    return;
  }

  await flushServerCoverage();
  generateCoverageReport();
};

export default globalTeardown;
