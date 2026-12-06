import "server-only";

export const isCollectionCommandEnvDebugEnabled = (
  envVarName: string,
): boolean =>
  process.env[envVarName] === "1" || process.env.NODE_ENV === "development";
