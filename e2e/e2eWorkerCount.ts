const DEFAULT_E2E_WORKER_COUNT = 4;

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

export const resolveE2eWorkerCount = ({
  isCi,
  isCloudAgent,
  cpuCount,
  ciWorkerCount,
  cloudWorkerCount,
}: {
  isCi: boolean;
  isCloudAgent: boolean;
  cpuCount: number;
  ciWorkerCount?: number;
  cloudWorkerCount?: number;
}): number | undefined => {
  if (isCi) {
    return positiveWorkerCount(ciWorkerCount) ?? DEFAULT_E2E_WORKER_COUNT;
  }

  if (!isCloudAgent) {
    return undefined;
  }

  const requestedWorkerCount =
    positiveWorkerCount(cloudWorkerCount) ?? DEFAULT_E2E_WORKER_COUNT;
  const availableCpuCount = Math.max(1, Math.floor(cpuCount) || 1);

  return Math.min(requestedWorkerCount, availableCpuCount);
};
