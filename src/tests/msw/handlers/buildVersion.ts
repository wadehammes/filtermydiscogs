import { HttpResponse, http } from "msw";
import { E2E_SERVER_LATEST_BUILD_VERSION } from "src/tests/msw/e2eBuildVersion.constants";

export const createDefaultBuildVersionApiHandlers = (options?: {
  version?: string;
}) => {
  const version = options?.version ?? E2E_SERVER_LATEST_BUILD_VERSION;

  const paths = [
    "/api/build-version",
    "http://localhost:6767/api/build-version",
    "http://127.0.0.1:6767/api/build-version",
  ] as const;

  return paths.map((path) =>
    http.get(path, () => HttpResponse.json({ version })),
  );
};
