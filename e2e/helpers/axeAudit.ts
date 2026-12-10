import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export type AxeViolationSummary = {
  id: string;
  impact: string | null | undefined;
  help: string;
  nodeCount: number;
};

export type AxeRouteAuditResult = {
  route: string;
  violationCount: number;
  violations: AxeViolationSummary[];
};

const summarizeViolations = (
  violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"],
): AxeViolationSummary[] =>
  violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodeCount: violation.nodes.length,
  }));

export const analyzeAxeViolations = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations;
};

export const auditAxeOnPage = async (
  page: Page,
  routeLabel: string,
): Promise<AxeRouteAuditResult> => {
  const violations = await analyzeAxeViolations(page);
  return {
    route: routeLabel,
    violationCount: violations.length,
    violations: summarizeViolations(violations),
  };
};

export const formatAxeRouteAuditReport = (
  results: AxeRouteAuditResult[],
): string => {
  const lines: string[] = [];
  const total = results.reduce((sum, row) => sum + row.violationCount, 0);

  lines.push(
    `axe route audit: ${total} violation rule(s) across ${results.length} route(s)`,
  );
  lines.push("");

  for (const row of results) {
    lines.push(`${row.route} — ${row.violationCount} rule(s)`);
    for (const violation of row.violations) {
      lines.push(
        `  [${violation.impact ?? "unknown"}] ${violation.id}: ${violation.help} (${violation.nodeCount} node(s))`,
      );
    }
    if (row.violations.length === 0) {
      lines.push("  (clean)");
    }
    lines.push("");
  }

  return lines.join("\n").trimEnd();
};

export const expectNoAxeViolations = async (page: Page) => {
  expect(await analyzeAxeViolations(page)).toEqual([]);
};
