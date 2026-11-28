const DEVELOPMENT_BUILD_VERSION = "development";

export const getAppBuildVersion = (): string =>
  process.env.VERCEL_GIT_COMMIT_SHA ??
  process.env.VERCEL_DEPLOYMENT_ID ??
  process.env.NEXT_PUBLIC_APP_BUILD_VERSION ??
  DEVELOPMENT_BUILD_VERSION;

export const getClientAppBuildVersion = (): string =>
  process.env.NEXT_PUBLIC_APP_BUILD_VERSION ?? DEVELOPMENT_BUILD_VERSION;

export const shouldCheckForDeploymentUpdates = (): boolean => {
  const clientVersion = getClientAppBuildVersion();

  if (clientVersion === DEVELOPMENT_BUILD_VERSION) {
    return false;
  }

  if (process.env.NEXT_PUBLIC_E2E_DEPLOYMENT_UPDATE_POLLING === "1") {
    return true;
  }

  return process.env.NEXT_PUBLIC_VERCEL_ENV === "production";
};

export const isNewerBuildAvailable = (
  mountedVersion: string,
  latestVersion: string | null,
): boolean => Boolean(latestVersion && latestVersion !== mountedVersion);
