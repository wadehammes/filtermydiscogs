import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const excludedSourcePatterns = [
  /\.d\.ts$/,
  /\.spec\.tsx?$/,
  /\.hook\.spec\.helpers\.ts$/,
  /\.spec\.harness\.tsx$/,
  /\.po\.tsx$/,
  /(^|\/)__mocks__\//,
  /(^|\/)src\/tests\//,
  /(^|\/)src\/proxy\.ts$/,
  /(^|\/)src\/instrumentation\.ts$/,
  /(^|\/)src\/instrumentation-client\.ts$/,
  /(^|\/)src\/lib\/axe\/runAxeDevScanner\.client\.ts$/,
];

export const normalizeE2eCoverageSourcePath = (sourcePath) => {
  const normalized = sourcePath.replaceAll("\\", "/");
  const srcIndex = normalized.lastIndexOf("/src/");

  if (normalized.startsWith("src/")) {
    return normalized;
  }

  if (srcIndex >= 0) {
    return normalized.slice(srcIndex + 1);
  }

  const bareSrcIndex = normalized.indexOf("src/");
  if (bareSrcIndex >= 0) {
    return normalized.slice(bareSrcIndex);
  }

  return normalized;
};

export const shouldIncludeE2eCoverageSource = (sourcePath) => {
  const normalized = normalizeE2eCoverageSourcePath(sourcePath);

  if (!normalized.startsWith("src/")) {
    return false;
  }

  if (!/\.(ts|tsx)$/.test(normalized)) {
    return false;
  }

  if (excludedSourcePatterns.some((pattern) => pattern.test(normalized))) {
    return false;
  }

  return fs.existsSync(path.join(root, normalized));
};

export const shouldIncludeE2eCoverageEntry = (url) => {
  if (!url || url.includes("manifest.js") || url.includes("node_modules")) {
    return false;
  }

  if (url.includes("/_next/")) {
    return true;
  }

  return /\/\.next\/(?:dev\/)?server\//.test(url);
};
