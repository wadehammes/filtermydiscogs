import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

export const TOKEN_BUDGETS = {
  alwaysLoaded: 8_000,
  agentsMarkdown: 2_000,
  alwaysApplyRules: 2_000,
  handbookPage: 1_500,
  reviewCommand: 2_000,
} as const;

const ALWAYS_APPLY_RULE = /^alwaysApply:\s*true\s*$/m;

export const readAlwaysApplyRuleFiles = (root: string): string[] => {
  const rulesDir = path.join(root, ".cursor/rules");
  if (!existsSync(rulesDir)) {
    return [];
  }

  return readdirSync(rulesDir)
    .filter((name) => name.endsWith(".mdc"))
    .filter((name) =>
      ALWAYS_APPLY_RULE.test(
        readUtf8(root, path.posix.join(".cursor/rules", name)),
      ),
    )
    .map((name) => path.posix.join(".cursor/rules", name))
    .sort();
};

export const estimateAlwaysApplyRulesTokens = (root: string): number => {
  const combined = readAlwaysApplyRuleFiles(root)
    .map((relative) => readUtf8(root, relative))
    .join("\n");
  return estimateTokens(combined);
};

export const LEGACY_OVERSIZED_PAGES = new Set([
  "docs/handbook/agent-workflow.md",
  "docs/handbook/README.md",
  "docs/handbook/architecture.md",
  "docs/handbook/components.md",
  "docs/handbook/components-catalog.md",
  "docs/handbook/components-testing.md",
  "docs/handbook/components-features.md",
  "docs/handbook/conventions.md",
  "docs/handbook/database.md",
  "docs/handbook/decisions.md",
  "docs/handbook/decisions/playbooks.md",
  "docs/handbook/decisions/README.md",
  "docs/handbook/discogs.md",
  "docs/handbook/factories.md",
  "docs/handbook/feature-guides/collection-command-palette.md",
  "docs/handbook/feature-guides/public-sharing.md",
  "docs/handbook/llms.md",
  "docs/handbook/llms-tasks.md",
  "docs/handbook/patterns.md",
  "docs/handbook/platform.md",
  "docs/handbook/playback-embed-invariants.md",
  "docs/handbook/playback-manual-queue.md",
  "docs/handbook/playback-embed-simplification.md",
  "docs/handbook/source-layout.md",
  ".cursor/skills/handbook-review/SKILL.md",
]);

export const estimateTokens = (text: string): number =>
  Math.ceil(text.length / 4);

const NEXT_DEV_AGENT_BLOCK =
  /<!-- BEGIN:nextjs-agent-(?:rules|upgrade) -->[\s\S]*?<!-- END:nextjs-agent-(?:rules|upgrade) -->\n?/g;

export const stripNextDevAgentBlocks = (agentsMarkdown: string): string =>
  agentsMarkdown.replace(NEXT_DEV_AGENT_BLOCK, "");

const readUtf8 = (root: string, relativePath: string): string => {
  const absolute = path.join(root, relativePath);
  return existsSync(absolute) ? readFileSync(absolute, "utf8") : "";
};

const llmsRoutingTableOnly = (llmsContent: string): string =>
  llmsContent
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .join("\n");

const listHandbookMarkdownFiles = (root: string): string[] => {
  const handbookDir = path.join(root, "docs/handbook");
  const files: string[] = [];

  const walk = (dir: string, prefix: string) => {
    for (const name of readdirSync(dir)) {
      const absolute = path.join(dir, name);
      const relative = path.posix.join(prefix, name);
      if (statSync(absolute).isDirectory()) {
        walk(absolute, relative);
      } else if (name.endsWith(".md")) {
        files.push(relative);
      }
    }
  };

  walk(handbookDir, "docs/handbook");
  return files.sort();
};

const overBudget = (
  label: string,
  tokens: number,
  budget: number,
  legacyGrandfather: Set<string>,
  relativePath?: string,
): string[] => {
  if (relativePath && legacyGrandfather.has(relativePath)) {
    return [];
  }
  return tokens > budget
    ? [`${label}: ~${tokens} tokens (budget ${budget})`]
    : [];
};

export const collectHandbookBudgetViolations = (
  root: string,
  legacyGrandfather: Set<string> = LEGACY_OVERSIZED_PAGES,
): string[] => {
  const agents = stripNextDevAgentBlocks(readUtf8(root, "AGENTS.md"));
  const llmsTable = llmsRoutingTableOnly(
    readUtf8(root, "docs/handbook/llms.md"),
  );

  const violations: string[] = [
    ...overBudget(
      "AGENTS.md (stripped, excl. Next.js CLI blocks)",
      estimateTokens(agents),
      TOKEN_BUDGETS.agentsMarkdown,
      legacyGrandfather,
    ),
    ...overBudget(
      "always loaded (AGENTS.md + llms.md table rows, excl. Next CLI blocks)",
      estimateTokens(`${agents}\n${llmsTable}`),
      TOKEN_BUDGETS.alwaysLoaded,
      legacyGrandfather,
    ),
    ...overBudget(
      ".cursor/rules/*.mdc (alwaysApply: true)",
      estimateAlwaysApplyRulesTokens(root),
      TOKEN_BUDGETS.alwaysApplyRules,
      legacyGrandfather,
    ),
    ...listHandbookMarkdownFiles(root).flatMap((relativePath) =>
      overBudget(
        relativePath,
        estimateTokens(readUtf8(root, relativePath)),
        TOKEN_BUDGETS.handbookPage,
        legacyGrandfather,
        relativePath,
      ),
    ),
  ];

  const reviewSkill = readUtf8(root, ".cursor/skills/handbook-review/SKILL.md");
  const reviewStub =
    readUtf8(root, ".cursor/commands/handbook-review.md") ||
    readUtf8(root, ".claude/commands/handbook-review.md");

  if (reviewSkill || reviewStub) {
    violations.push(
      ...overBudget(
        ".cursor/skills/handbook-review/SKILL.md (on-demand; slash stub is thin)",
        estimateTokens(`${reviewSkill}\n${reviewStub}`),
        TOKEN_BUDGETS.reviewCommand,
        legacyGrandfather,
        ".cursor/skills/handbook-review/SKILL.md",
      ),
    );
  }

  return violations;
};

export const formatHandbookBudgetViolations = (violations: string[]): string =>
  [
    "Handbook token budget violations (chars/4 estimate):",
    ...violations.map((line) => `  - ${line}`),
    "",
    "See docs/handbook/agent-workflow.md → Context efficiency (tokens).",
  ].join("\n");
