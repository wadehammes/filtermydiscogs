import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CoverageReport } from "monocart-coverage-reports";
import {
  normalizeE2eCoverageSourcePath,
  shouldIncludeE2eCoverageEntry,
  shouldIncludeE2eCoverageSource,
} from "./e2e-coverage-paths.mjs";
import { flattenE2eCoverageSourceMap } from "./e2e-coverage-sourcemap.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const browserDir = path.join(root, "coverage/e2e-raw/browser");
const serverDir = path.join(root, "coverage/e2e-v8-server");
const outputDir = path.join(root, "coverage/e2e");

const readJsonFiles = (dir) => {
  if (!fs.existsSync(dir)) {
    return [];
  }

  return fs
    .readdirSync(dir)
    .filter((filename) => filename.endsWith(".json"))
    .map((filename) => {
      const filePath = path.join(dir, filename);
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    });
};

const sourceMappingUrlPattern =
  /(?:\/\/[#@]|\/\*)\s*sourceMappingURL=([^\s*]+)/;

const readSourceMapForFile = (filePath, source) => {
  const match = source.match(sourceMappingUrlPattern);
  const mapPath = match
    ? path.resolve(path.dirname(filePath), match[1])
    : `${filePath}.map`;

  if (!fs.existsSync(mapPath)) {
    return undefined;
  }

  return JSON.parse(fs.readFileSync(mapPath, "utf8"));
};

const resolveCoverageFilePath = (url) => {
  if (url.startsWith("file:")) {
    return fileURLToPath(url);
  }

  try {
    const pathname = new URL(url).pathname;
    if (pathname.startsWith("/_next/static/")) {
      return path.join(root, ".next", pathname.slice("/_next/".length));
    }
  } catch {
    return null;
  }

  return null;
};

const attachSourceAndMap = async (entry) => {
  const filePath = resolveCoverageFilePath(entry.url);
  if (!(filePath && fs.existsSync(filePath))) {
    return entry;
  }

  const source = entry.source ?? fs.readFileSync(filePath, "utf8");
  const sourceMap = entry.sourceMap ?? readSourceMapForFile(filePath, source);
  const flattenedSourceMap = sourceMap
    ? await flattenE2eCoverageSourceMap(sourceMap)
    : undefined;

  return {
    ...entry,
    source,
    ...(flattenedSourceMap ? { sourceMap: flattenedSourceMap } : {}),
  };
};

const collectBrowserEntries = () =>
  readJsonFiles(browserDir).flatMap((payload) =>
    Array.isArray(payload) ? payload : [],
  );

const collectServerEntries = async () => {
  const entries = readJsonFiles(serverDir).flatMap((payload) => {
    const coverageList = Array.isArray(payload?.result) ? payload.result : [];
    return coverageList.filter((entry) =>
      shouldIncludeE2eCoverageEntry(entry.url),
    );
  });

  return await Promise.all(entries.map(attachSourceAndMap));
};

const coverageEntries = await Promise.all(
  [
    ...collectBrowserEntries().filter((entry) =>
      shouldIncludeE2eCoverageEntry(entry.url),
    ),
    ...(await collectServerEntries()),
  ].map(attachSourceAndMap),
);

if (coverageEntries.length === 0) {
  console.error("generate-e2e-coverage: no browser or server coverage entries");
  process.exit(1);
}

const report = new CoverageReport({
  name: "Playwright e2e coverage",
  outputDir,
  baseDir: root,
  entryFilter: (entry) => shouldIncludeE2eCoverageEntry(entry.url),
  sourceFilter: (sourcePath) =>
    shouldIncludeE2eCoverageSource(normalizeE2eCoverageSourcePath(sourcePath)),
  sourcePath: (filePath) => normalizeE2eCoverageSourcePath(filePath),
  outputFilter: (entry) =>
    shouldIncludeE2eCoverageSource(
      normalizeE2eCoverageSourcePath(entry.sourcePath),
    ),
  all: {
    dir: "src",
    filter: (filePath) =>
      shouldIncludeE2eCoverageSource(normalizeE2eCoverageSourcePath(filePath)),
  },
  reports: ["console-summary", ["lcovonly", { file: "lcov.info" }]],
});

await report.add(coverageEntries);
await report.generate();

const lcovPath = path.join(outputDir, "lcov.info");
if (!fs.existsSync(lcovPath)) {
  console.error(`generate-e2e-coverage: missing ${lcovPath}`);
  process.exit(1);
}

console.log(`generate-e2e-coverage: wrote ${lcovPath}`);
