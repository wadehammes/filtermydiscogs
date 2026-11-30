import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const requireFromRoot = (root: string) =>
  createRequire(join(root, "package.json"));

const headingSlug = (title: string): string =>
  title
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const headingSlugVariants = (title: string): string[] => {
  const primary = headingSlug(title);
  const slashSeparated = title
    .toLowerCase()
    .trim()
    .replace(/\s*\/\s*/g, "--")
    .replace(/[^\w-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return primary === slashSeparated ? [primary] : [primary, slashSeparated];
};

const collectMarkdownHeadingSlugs = (filePath: string): Set<string> => {
  const slugs = new Set<string>();
  const lines = readFileSync(filePath, "utf8").split("\n");

  for (const line of lines) {
    const match = /^#{1,6}\s+(.+)$/.exec(line);
    if (match?.[1]) {
      for (const variant of headingSlugVariants(match[1])) {
        slugs.add(variant);
      }
    }
  }

  const body = readFileSync(filePath, "utf8");
  for (const match of body.matchAll(/\]\(#([-a-z0-9]+)\)/gi)) {
    if (match[1]) {
      slugs.add(match[1]);
    }
  }

  return slugs;
};

const parseHandbookHref = (href: string): { file: string; hash: string } => {
  const normalized = href.replace(/^docs\/handbook\//, "");
  const hashIndex = normalized.indexOf("#");
  const filePart =
    hashIndex === -1 ? normalized : normalized.slice(0, hashIndex);
  const rawHash = hashIndex === -1 ? "" : normalized.slice(hashIndex + 1);
  const hash = rawHash.replace(/[.,;:)\]]+$/g, "");

  return {
    file: join("docs/handbook", filePart),
    hash,
  };
};

const validateHandbookHref = (root: string, href: string): string | null => {
  const { file, hash } = parseHandbookHref(href);
  const absolute = join(root, file);

  if (!existsSync(absolute)) {
    return `missing file: ${href}`;
  }

  if (!hash) {
    return null;
  }

  const slugs = collectMarkdownHeadingSlugs(absolute);
  if (!slugs.has(hash)) {
    return `missing heading #${hash} in ${href}`;
  }

  return null;
};

export const collectHandbookBiomeLinkViolations = (root: string): string[] => {
  const violations: string[] = [];
  const { HANDBOOK_BIOME_BUILTIN_RULES } = requireFromRoot(root)(
    "./tools/biome/handbookBuiltinRules.mjs",
  ) as {
    HANDBOOK_BIOME_BUILTIN_RULES: { handbook: string }[];
  };

  for (const rule of HANDBOOK_BIOME_BUILTIN_RULES) {
    const issue = validateHandbookHref(root, rule.handbook);
    if (issue) {
      violations.push(`${rule.handbook}: ${issue}`);
    }
  }

  const gritDir = join(root, "tools/biome/plugins");
  const gritFiles = readdirSync(gritDir)
    .filter((name) => name.endsWith(".grit"))
    .map((name) => join(gritDir, name));

  for (const gritPath of gritFiles) {
    const contents = readFileSync(gritPath, "utf8");
    const matches = contents.matchAll(/docs\/handbook\/[a-z0-9./#_-]+/gi);

    for (const match of matches) {
      const href = match[0].replace(/[.,;:)\]]+$/g, "");
      const issue = validateHandbookHref(root, href);
      if (issue) {
        violations.push(`${gritPath}: ${href}: ${issue}`);
      }
    }
  }

  const biomeJson = readFileSync(join(root, "biome.json"), "utf8");
  const biomeHrefMatches = biomeJson.matchAll(
    /docs\/handbook\/[a-z0-9#_.-]+/gi,
  );

  for (const match of biomeHrefMatches) {
    const href = match[0];
    const issue = validateHandbookHref(root, href);
    if (issue) {
      violations.push(`biome.json: ${href}: ${issue}`);
    }
  }

  return violations;
};

export const formatHandbookBiomeLinkViolations = (
  violations: string[],
): string =>
  [`Handbook Biome link drift (${violations.length}):`, ...violations].join(
    "\n",
  );
