#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const TARGET = Number.parseInt(process.argv[2] ?? "90", 10);
const SUMMARY_PATH = resolve("coverage/coverage-summary.json");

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

console.log(
  `Line coverage: ${total.lines.pct}% (${total.lines.covered}/${total.lines.total}); target ${TARGET}%`,
);
console.log(`Approx. ${gap} more lines need coverage to reach ${TARGET}%.\n`);
console.log(`Top files below ${TARGET}% (min 20 lines, by gap to target):`);
for (const row of rows.slice(0, 30)) {
  console.log(
    `  ${String(row.missToTarget).padStart(4)}  ${row.pct.toFixed(1).padStart(5)}%  ${row.file}`,
  );
}
