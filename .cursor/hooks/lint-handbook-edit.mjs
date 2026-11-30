#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";

const TOOLING = "cursor";

const readPayload = () => {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
};

const realPath = (path) => {
  try {
    return realpathSync(path);
  } catch {
    try {
      return join(realpathSync(dirname(path)), basename(path));
    } catch {
      return path;
    }
  }
};

const payload = readPayload();
const projectDir = realPath(
  process.env.CURSOR_PROJECT_DIR ||
    payload.workspace_roots?.[0] ||
    payload.cwd ||
    process.cwd(),
);
const { isHandbookBiomeHookRule } = createRequire(import.meta.url)(
  join(projectDir, "tools/biome/handbookBuiltinRules.mjs"),
);
const biomeBin = join(projectDir, "node_modules/.bin/biome");
const toolInput = payload.tool_input ?? {};
const rawPath = toolInput.file_path ?? toolInput.path ?? "";
const filePath = rawPath ? realPath(resolve(projectDir, rawPath)) : "";

const isLintedFile = (path) => {
  const fromRoot = relative(projectDir, path);

  return (
    path !== "" &&
    !fromRoot.startsWith("..") &&
    !isAbsolute(fromRoot) &&
    !fromRoot.split("/").includes("node_modules") &&
    /\.(?:tsx?|css)$/.test(path) &&
    !path.endsWith(".d.ts")
  );
};

const decode = (text) =>
  text
    .replaceAll("%0D", "")
    .replaceAll("%0A", " ")
    .replaceAll("%3A", ":")
    .replaceAll("%2C", ",")
    .replaceAll("%25", "%");

const biomeOutput = (path) => {
  try {
    return execFileSync(
      biomeBin,
      ["lint", path, "--reporter=github", "--max-diagnostics=none"],
      {
        cwd: projectDir,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
  } catch (error) {
    return typeof error.stdout === "string" ? error.stdout : "";
  }
};

const handbookDiagnostics = (path) =>
  existsSync(path)
    ? biomeOutput(path)
        .split("\n")
        .map((line) =>
          line.match(
            /^::(?:error|warning|notice) title=([^,]+),.*?,line=(\d+),.*?::(.*)$/,
          ),
        )
        .filter((match) => match && isHandbookBiomeHookRule(match[1]))
        .map(([, rule, line, message]) => ({
          key: `${rule}: ${decode(message)}`,
          line: Number(line),
          message: decode(message),
        }))
    : [];

const countsByKey = (diagnostics) => {
  const counts = {};

  for (const { key } of diagnostics) {
    counts[key] = (counts[key] ?? 0) + 1;
  }

  return counts;
};

const stateDir = () => {
  try {
    const gitDir = execFileSync("git", ["rev-parse", "--git-dir"], {
      cwd: projectDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    return join(resolve(projectDir, gitDir), "fmd-handbook-lint");
  } catch {
    return join(tmpdir(), "fmd-handbook-lint");
  }
};

const stateFile = () => {
  const edit =
    payload.tool_use_id ||
    `${payload.session_id ?? payload.conversation_id ?? "session"}:${filePath}`;

  return join(
    stateDir(),
    `${createHash("sha256").update(edit).digest("hex").slice(0, 16)}.json`,
  );
};

const recordBaseline = () => {
  const file = stateFile();
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(
    file,
    JSON.stringify(countsByKey(handbookDiagnostics(filePath))),
  );
};

const readBaseline = () => {
  const file = stateFile();

  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  } finally {
    rmSync(file, { force: true });
  }
};

const newViolations = () => {
  const baseline = readBaseline();

  if (baseline === null) {
    return { reasons: [], ruleTitles: [] };
  }

  const after = handbookDiagnostics(filePath);
  const afterCounts = countsByKey(after);
  const keys = Object.keys(afterCounts).filter(
    (key) => afterCounts[key] > (baseline[key] ?? 0),
  );

  return {
    reasons: keys.map((key) => {
      const matching = after.filter((diagnostic) => diagnostic.key === key);
      const lines = matching.map((diagnostic) => diagnostic.line).join(", ");

      return `${matching[0].message} (line ${lines})`;
    }),
    ruleTitles: keys.map((key) => key.slice(0, Math.max(0, key.indexOf(": ")))),
  };
};

const handbookLinkForRule = (title) => {
  const { HANDBOOK_BIOME_BUILTIN_RULES } = createRequire(import.meta.url)(
    join(projectDir, "tools/biome/handbookBuiltinRules.mjs"),
  );
  const rule = HANDBOOK_BIOME_BUILTIN_RULES.find(
    (entry) => entry.title === title,
  );

  return (
    rule?.handbook ?? "docs/handbook/conventions.md#formatting-and-linting"
  );
};

const report = (reasons, ruleTitles) => {
  const links = [...new Set(ruleTitles)]
    .map((title) => `${title} → ${handbookLinkForRule(title)}`)
    .join("\n- ");
  const reason = `This edit to ${relative(projectDir, filePath)} broke a handbook rule that Biome checks. Fix it before moving on:\n- ${reasons.join("\n- ")}${
    links ? `\nHandbook:\n- ${links}` : ""
  }`;

  process.stdout.write(
    JSON.stringify(
      TOOLING === "cursor"
        ? { additional_context: reason }
        : { decision: "block", reason },
    ),
  );
};

const main = () => {
  if (!(isLintedFile(filePath) && existsSync(biomeBin))) {
    return;
  }

  if (process.argv[2] === "before") {
    recordBaseline();
    return;
  }

  const { reasons, ruleTitles } = newViolations();

  if (reasons.length > 0) {
    report(reasons, ruleTitles);
  }
};

main();
