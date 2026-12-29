const DEFAULT_E2E_WORKER_COUNT = 4;
const DEFAULT_E2E_CI_WORKER_COUNT = 4;
const DEFAULT_E2E_COVERAGE_WORKER_COUNT = 2;

type CloudAgentE2eEnv = {
  CURSOR_AGENT?: string | undefined;
  CURSOR_AGENT_SOCKET?: string | undefined;
};

export const isCloudAgentE2eRuntime = (
  env: CloudAgentE2eEnv = {
    CURSOR_AGENT: process.env.CURSOR_AGENT,
    CURSOR_AGENT_SOCKET: process.env.CURSOR_AGENT_SOCKET,
  },
): boolean =>
  env.CURSOR_AGENT === "1" ||
  (typeof env.CURSOR_AGENT_SOCKET === "string" &&
    env.CURSOR_AGENT_SOCKET.length > 0);

const positiveWorkerCount = (value: number | undefined): number | undefined => {
  if (value === undefined || !Number.isFinite(value) || value <= 0) {
    return undefined;
  }

  return Math.floor(value);
};

export const buildE2eWebServerNodeOptions = ({
  isE2eCoverage,
  inspectPort,
}: {
  isE2eCoverage: boolean;
  inspectPort: number;
}): string => {
  if (!isE2eCoverage) {
    return "";
  }

  return `--max-old-space-size=4096 --inspect=${inspectPort}`;
};

export const resolveE2eWorkerCount = ({
  isCi,
  isCloudAgent,
  isE2eCoverage,
  cpuCount,
  ciWorkerCount,
  cloudWorkerCount,
}: {
  isCi: boolean;
  isCloudAgent: boolean;
  isE2eCoverage: boolean;
  cpuCount: number;
  ciWorkerCount?: number;
  cloudWorkerCount?: number;
}): number | undefined => {
  const defaultCiWorkers = isE2eCoverage
    ? DEFAULT_E2E_COVERAGE_WORKER_COUNT
    : DEFAULT_E2E_CI_WORKER_COUNT;
  const defaultCloudWorkers = isE2eCoverage
    ? DEFAULT_E2E_COVERAGE_WORKER_COUNT
    : DEFAULT_E2E_WORKER_COUNT;

  if (isCi) {
    return positiveWorkerCount(ciWorkerCount) ?? defaultCiWorkers;
  }

  if (!isCloudAgent) {
    return undefined;
  }

  const requestedWorkerCount =
    positiveWorkerCount(cloudWorkerCount) ?? defaultCloudWorkers;
  const availableCpuCount = Math.max(1, Math.floor(cpuCount) || 1);

  return Math.min(requestedWorkerCount, availableCpuCount);
};
