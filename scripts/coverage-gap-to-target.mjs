#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const TARGET = Number.parseInt(process.argv[2] ?? "90", 10);
const SHOW_FULL_PATHS =
  process.argv.includes("--full-paths") ||
  process.env.COVERAGE_GAP_FULL_PATHS === "1";
const SUMMARY_PATH = resolve("coverage/coverage-summary.json");

const truncateMiddle = (text, maxLen) => {
  if (text.length <= maxLen) {
    return text;
  }
  if (maxLen < 8) {
    return text.slice(0, maxLen);
  }
  const keep = maxLen - 1;
  const start = Math.ceil(keep / 2);
  const end = Math.floor(keep / 2);
  return `${text.slice(0, start)}…${text.slice(-end)}`;
};

const summary = JSON.parse(readFileSync(SUMMARY_PATH, "utf8"));
const { total } = summary;

const needCovered = Math.ceil((total.lines.total * TARGET) / 100);
const gap = Math.max(0, needCovered - total.lines.covered);

const rows = Object.entries(summary)
  .filter(([key]) => key !== "total")
  .map(([file, metrics]) => {
    const { lines } = metrics;
    const missToTarget = Math.max(
      0,
      Math.ceil((lines.total * TARGET) / 100) - lines.covered,
    );
    return {
      file: file.replace(`${process.cwd()}/`, ""),
      pct: lines.pct,
      missToTarget,
      lines: lines.total,
    };
  })
  .filter((row) => row.lines >= 20 && row.pct < TARGET && row.missToTarget > 0)
  .sort((a, b) => b.missToTarget - a.missToTarget);

const topN = 30;
const displayed = rows.slice(0, topN);

const termWidth = process.stdout.columns ?? 100;
const pathWidth = SHOW_FULL_PATHS
  ? Math.max(...displayed.map((row) => row.file.length), 40)
  : Math.max(40, Math.min(72, termWidth - 18));

console.log(
  `Line coverage: ${total.lines.pct}% (${total.lines.covered}/${total.lines.total}) · target ${TARGET}%`,
);
console.log(`About ${gap} more covered lines needed to reach ${TARGET}%.\n`);

if (displayed.length === 0) {
  console.log(`No files ≥20 lines below ${TARGET}% (by gap to target).`);
  process.exit(0);
}

console.log(
  `Top ${displayed.length} files below ${TARGET}% (min 20 lines, by gap):\n`,
);
console.log(
  `  ${"GAP".padStart(4)}  ${"cov%".padStart(5)}  ${"file".padEnd(pathWidth)}`,
);
console.log(`  ${"─".repeat(4)}  ${"─".repeat(5)}  ${"─".repeat(pathWidth)}`);

for (const row of displayed) {
  const file = SHOW_FULL_PATHS
    ? row.file.padEnd(pathWidth)
    : truncateMiddle(row.file, pathWidth).padEnd(pathWidth);
  console.log(
    `  ${String(row.missToTarget).padStart(4)}  ${row.pct.toFixed(1).padStart(5)}  ${file}`,
  );
}

if (rows.length > topN) {
  console.log(
    `\n  … ${rows.length - topN} more file(s) below ${TARGET}% (widen terminal or COVERAGE_GAP_FULL_PATHS=1 pnpm coverage:gap).`,
  );
}
