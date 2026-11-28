import { HttpResponse, http } from "msw";
import { E2E_SERVER_LATEST_BUILD_VERSION } from "src/tests/msw/e2eBuildVersion.constants";

export const createDefaultBuildVersionApiHandlers = (options?: {
  version?: string;
}) => {
  const version = options?.version ?? E2E_SERVER_LATEST_BUILD_VERSION;

  return [http.get("/api/build-version", () => HttpResponse.json({ version }))];
};
