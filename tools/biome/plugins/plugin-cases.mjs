import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// Each handbook plugin in this folder has code it must flag and code it must
// leave alone. Add both kinds of case when you add or change a plugin. The
// cases run against a temp copy of biome.json and the plugins, so nothing is
// written to the project.
const pluginsDir = dirname(fileURLToPath(import.meta.url));
const projectDir = join(pluginsDir, "../../..");
const biomeBin = join(projectDir, "node_modules/.bin/biome");
const config = JSON.parse(readFileSync(join(projectDir, "biome.json"), "utf8"));

const PROBE_FILES = {
  component: "src/components/Probe/Probe.component.tsx",
  css: "src/components/Probe/Probe.module.css",
  factory: "src/tests/factories/Probe.factory.ts",
  hookSpec: "src/hooks/queries/useProbeQuery.spec.ts",
  mutationSpec: "src/hooks/mutations/useSaveProbeMutation.spec.ts",
  outsideSrc: "scripts/probe.ts",
  pageObject: "src/components/Probe/Probe.po.tsx",
  pageObjectImportOrderFlag: "src/components/Probe/ProbeImportOrderFlag.po.tsx",
  pageObjectImportOrderMockFirst:
    "src/components/Probe/ProbeImportOrderMockFirst.po.tsx",
  pageObjectImportOrderMockAfter:
    "src/components/Probe/ProbeImportOrderMockAfter.po.tsx",
  plainTs: "src/utils/probe.helpers.ts",
  spec: "src/components/Probe/Probe.spec.tsx",
};

const CASES = [
  {
    code: "function helper() {\n  return 1;\n}",
    file: "component",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "a declaration",
  },
  {
    code: "export function Exported() {\n  return null;\n}",
    file: "component",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "an export",
  },
  {
    code: "export default function DefaultExported() {\n  return null;\n}",
    file: "component",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "a default export",
  },
  {
    code: "export async function loadAll() {\n  return 1;\n}",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "an async function",
  },
  {
    code: "function identity<T>(value: T) {\n  return value;\n}",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "type parameters",
  },
  {
    code: 'export const Resizer = () => {\n  useEffect(() => {\n    function onResize() {\n      return 1;\n    }\n    window.addEventListener("resize", onResize);\n  }, []);\n\n  return null;\n};',
    file: "component",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "a declaration nested in an effect",
  },
  {
    code: "function makeRow() {\n  return 1;\n}",
    file: "spec",
    flagged: true,
    plugin: "js-no-function-declarations",
    scenario: "a spec",
  },
  {
    code: "export const arrow = () => 1;",
    file: "plainTs",
    flagged: false,
    plugin: "js-no-function-declarations",
    scenario: "an arrow function",
  },
  {
    code: "export const legacy = function () {\n  return 1;\n};",
    file: "plainTs",
    flagged: false,
    plugin: "js-no-function-declarations",
    scenario: "a function expression",
  },
  {
    code: "export function* sequence() {\n  yield 1;\n}",
    file: "plainTs",
    flagged: false,
    plugin: "js-no-function-declarations",
    scenario: "a generator, which needs the keyword",
  },
  {
    code: "function script() {\n  return 1;\n}",
    file: "outsideSrc",
    flagged: false,
    plugin: "js-no-function-declarations",
    scenario: "outside src/",
  },
  {
    code: "export const WithFc: FC<Props> = (props) => null;",
    file: "component",
    flagged: true,
    plugin: "js-no-react-fc",
    scenario: "FC",
  },
  {
    code: "export const WithReactFc: React.FC = () => null;",
    file: "component",
    flagged: true,
    plugin: "js-no-react-fc",
    scenario: "React.FC",
  },
  {
    code: "export const WithFunctionComponent: FunctionComponent<Props> = () => null;",
    file: "component",
    flagged: true,
    plugin: "js-no-react-fc",
    scenario: "FunctionComponent",
  },
  {
    code: "export const WithReactFunctionComponent: React.FunctionComponent = () => null;",
    file: "component",
    flagged: true,
    plugin: "js-no-react-fc",
    scenario: "React.FunctionComponent",
  },
  {
    code: "export const WithVfc: VFC<Props> = () => null;",
    file: "component",
    flagged: true,
    plugin: "js-no-react-fc",
    scenario: "VFC",
  },
  {
    code: "interface IconProps {\n  icon?: FC<SvgProps>;\n}",
    file: "component",
    flagged: false,
    plugin: "js-no-react-fc",
    scenario: "a component-typed prop",
  },
  {
    code: "export const icons: Record<string, FC> = {};",
    file: "component",
    flagged: false,
    plugin: "js-no-react-fc",
    scenario: "a map of components",
  },
  {
    code: "export const Typed = (props: TypedProps) => <div>{props.label}</div>;",
    file: "component",
    flagged: false,
    plugin: "js-no-react-fc",
    scenario: "typed props",
  },
  {
    code: "export const Wrapper: FC = () => null;",
    file: "outsideSrc",
    flagged: false,
    plugin: "js-no-react-fc",
    scenario: "outside src/",
  },
  {
    code: "export const andShortcut = classNames(styles.row, isOpen && styles.open);",
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "&&",
  },
  {
    code: "export const negated = classNames(styles.row, !isOpen && styles.closed);",
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a negated &&",
  },
  {
    code: "export const chained = classNames(isOpen && isActive && styles.both);",
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a chained &&",
  },
  {
    code: "export const toUndefined = isOpen ? styles.open : undefined;",
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a ternary to undefined",
  },
  {
    code: 'export const toEmpty = isOpen ? styles.open : "";',
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a ternary to an empty string",
  },
  {
    code: "export const twoClasses = isOpen ? styles.open : styles.closed;",
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a ternary between two classes",
  },
  {
    code: "export const Inline = () => <div className={isOpen && styles.open} />;",
    file: "component",
    flagged: true,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "an inline className",
  },
  {
    code: "export const objectForm = classNames(styles.row, { [styles.open]: isOpen });",
    file: "component",
    flagged: false,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "the object form",
  },
  {
    code: "export const withProp = classNames(styles.row, className);",
    file: "component",
    flagged: false,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a className prop",
  },
  {
    code: "export const element = isOpen ? <div className={styles.open} /> : null;",
    file: "component",
    flagged: false,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "a ternary that renders an element",
  },
  {
    code: "export const shortcut = isOpen && styles.open;",
    file: "outsideSrc",
    flagged: false,
    plugin: "js-no-conditional-class-shortcut",
    scenario: "outside src/",
  },
  {
    code: "export const tmp = 1;",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-placeholder-names",
    scenario: "const",
  },
  {
    code: "export let val = 1;",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-placeholder-names",
    scenario: "let",
  },
  {
    code: "export const twice = (foo: number) => foo * 2;",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-placeholder-names",
    scenario: "a parameter",
  },
  {
    code: "export const unpack = (input: Input) => {\n  const { raw } = input;\n\n  return raw;\n};",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-placeholder-names",
    scenario: "a destructured binding",
  },
  {
    code: "export const temperature = 1;",
    file: "plainTs",
    flagged: false,
    plugin: "js-no-placeholder-names",
    scenario: "a name that starts with one",
  },
  {
    code: 'export const rawBaseUrl = "";',
    file: "plainTs",
    flagged: false,
    plugin: "js-no-placeholder-names",
    scenario: "a longer name",
  },
  {
    code: "export const encodedValue = 1;",
    file: "plainTs",
    flagged: false,
    plugin: "js-no-placeholder-names",
    scenario: "a semantic name",
  },
  {
    code: "export const tmp = 1;",
    file: "outsideSrc",
    flagged: false,
    plugin: "js-no-placeholder-names",
    scenario: "outside src/",
  },
  {
    code: "class ProbeFactory extends BaseFactory<Probe> {}",
    file: "component",
    flagged: true,
    plugin: "js-factory-location",
    scenario: "next to a component",
  },
  {
    code: "export class RowFactory extends BaseFactory {}",
    file: "plainTs",
    flagged: true,
    plugin: "js-factory-location",
    scenario: "an exported factory in src/utils/",
  },
  {
    code: "export class ProbeFactory extends BaseFactory<Probe> {}",
    file: "factory",
    flagged: false,
    plugin: "js-factory-location",
    scenario: "src/tests/factories/",
  },
  {
    code: "class Other extends Base<Probe> {}",
    file: "component",
    flagged: false,
    plugin: "js-factory-location",
    scenario: "another base class",
  },
  {
    code: 'jest.mock("src/hooks/queries/useProbeQuery");',
    file: "spec",
    flagged: true,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "a query hook",
  },
  {
    code: 'jest.mock("src/hooks/mutations/useSaveProbeMutation");',
    file: "spec",
    flagged: true,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "a mutation hook",
  },
  {
    code: "jest.mock('src/hooks/queries/useProbeQuery', () => ({ useProbeQuery: jest.fn() }));",
    file: "spec",
    flagged: true,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "single quotes and a factory",
  },
  {
    code: "jest.mocked(useProbeQuery);",
    file: "spec",
    flagged: true,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "mocked() on a query hook",
  },
  {
    code: "jest.mocked(useSaveProbeMutation);",
    file: "spec",
    flagged: true,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "mocked() on a mutation hook",
  },
  {
    code: 'jest.mock("src/hooks/queries/useProbeQuery");',
    file: "pageObject",
    flagged: true,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "a page object",
  },
  {
    code: 'jest.mock("src/api/urls");',
    file: "spec",
    flagged: false,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "the API module",
  },
  {
    code: "jest.mocked(fetch);",
    file: "spec",
    flagged: false,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "mocked() on something else",
  },
  {
    code: 'jest.mock("src/hooks/queries/useProbeQuery");',
    file: "component",
    flagged: false,
    plugin: "js-test-no-mocked-query-hooks",
    scenario: "a file that isn't a test",
  },
  {
    code: 'await userEvent.click(screen.getByRole("button"));',
    file: "spec",
    flagged: true,
    plugin: "js-test-no-direct-user-event",
    scenario: "a direct userEvent call",
  },
  {
    code: 'const user = userEvent.setup();\nawait user.click(screen.getByRole("button"));',
    file: "spec",
    flagged: false,
    plugin: "js-test-no-direct-user-event",
    scenario: "userEvent.setup()",
  },
  {
    code: "userEvent.setup({ pointerEventsCheck: 0 });",
    file: "spec",
    flagged: false,
    plugin: "js-test-no-direct-user-event",
    scenario: "setup options",
  },
  {
    code: 'import { api } from "src/api/urls";\n\njest.mock("src/utils/toast");\n\nimport { ContactForm } from "./ContactForm.component";\n\nexport const probe = api;',
    file: "pageObjectImportOrderFlag",
    flagged: true,
    plugin: "js-test-no-mock-between-imports",
    scenario: "jest.mock between imports",
  },
  {
    code: 'jest.mock("src/utils/toast", () => ({\n  toast: { success: jest.fn() },\n}));\n\nimport { ContactForm } from "./ContactForm.component";',
    file: "pageObjectImportOrderMockFirst",
    flagged: false,
    plugin: "js-test-no-mock-between-imports",
    scenario: "jest.mock before imports only",
  },
  {
    code: 'import { api } from "src/api/urls";\nimport { ContactForm } from "./ContactForm.component";\n\njest.mock("src/api/urls");',
    file: "pageObjectImportOrderMockAfter",
    flagged: false,
    plugin: "js-test-no-mock-between-imports",
    scenario: "jest.mock after imports",
  },
  {
    code: 'import { api } from "src/api/urls";\n\njest.mock("src/utils/toast");\n\nimport { ContactForm } from "./ContactForm.component";',
    file: "plainTs",
    flagged: false,
    plugin: "js-test-no-mock-between-imports",
    scenario: "a non-test file",
  },
  {
    code: 'describe("useProbeQuery", () => {});',
    file: "hookSpec",
    flagged: true,
    plugin: "js-test-no-hook-layer-specs",
    scenario: "a query hook spec",
  },
  {
    code: 'describe("useSaveProbeMutation", () => {});',
    file: "mutationSpec",
    flagged: true,
    plugin: "js-test-no-hook-layer-specs",
    scenario: "a mutation hook spec",
  },
  {
    code: 'describe("Probe", () => {});',
    file: "spec",
    flagged: false,
    plugin: "js-test-no-hook-layer-specs",
    scenario: "a component spec",
  },
  {
    code: 'export const heading = () => screen.getByRole("heading");',
    file: "pageObject",
    flagged: true,
    plugin: "js-test-page-object-no-screen-queries",
    scenario: "getBy",
  },
  {
    code: 'export const rows = () => screen.findAllByText("row");',
    file: "pageObject",
    flagged: true,
    plugin: "js-test-page-object-no-screen-queries",
    scenario: "findAllBy",
  },
  {
    code: 'export const missing = () => screen.queryByTestId("rhProbe");',
    file: "pageObject",
    flagged: true,
    plugin: "js-test-page-object-no-screen-queries",
    scenario: "queryBy",
  },
  {
    code: "export const inside = (element: HTMLElement) => within(element);",
    file: "pageObject",
    flagged: true,
    plugin: "js-test-page-object-no-screen-queries",
    scenario: "within",
  },
  {
    code: "export const showDom = () => screen.debug();",
    file: "pageObject",
    flagged: false,
    plugin: "js-test-page-object-no-screen-queries",
    scenario: "screen.debug",
  },
  {
    code: 'screen.getByRole("heading");',
    file: "spec",
    flagged: false,
    plugin: "js-test-page-object-no-screen-queries",
    scenario: "a query in a spec",
  },
  {
    code: ".pixels {\n  margin-top: 4px;\n}",
    file: "css",
    flagged: true,
    plugin: "css-no-margin-top",
    scenario: "a length",
  },
  {
    code: ".token {\n  margin-top: var(--sizing-2);\n}",
    file: "css",
    flagged: true,
    plugin: "css-no-margin-top",
    scenario: "a token",
  },
  {
    code: ".auto {\n  margin-top: auto;\n}",
    file: "css",
    flagged: true,
    plugin: "css-no-margin-top",
    scenario: "auto",
  },
  {
    code: ".zero {\n  margin-top: 0;\n}",
    file: "css",
    flagged: false,
    plugin: "css-no-margin-top",
    scenario: "margin-top: 0",
  },
  {
    code: ".zeroPx {\n  margin-top: 0px;\n}",
    file: "css",
    flagged: false,
    plugin: "css-no-margin-top",
    scenario: "margin-top: 0px",
  },
  {
    code: ".scroll {\n  scroll-margin-top: var(--sizing-4);\n}",
    file: "css",
    flagged: false,
    plugin: "css-no-margin-top",
    scenario: "scroll-margin-top",
  },
  {
    code: ".stack {\n  display: flex;\n  flex-direction: column;\n  gap: var(--sizing-2);\n}",
    file: "css",
    flagged: false,
    plugin: "css-no-margin-top",
    scenario: "gap",
  },
  {
    code: "@media (width >= 1120px) {\n  .wide {\n    color: blue;\n  }\n}",
    file: "css",
    flagged: true,
    plugin: "css-no-toplevel-media",
    scenario: "a top-level query",
  },
  {
    code: ".nested {\n  color: red;\n\n  @media (width >= 800px) {\n    color: blue;\n  }\n}",
    file: "css",
    flagged: false,
    plugin: "css-no-toplevel-media",
    scenario: "a query nested in its rule",
  },
  {
    code: "@custom-media --wide (width >= 800px);",
    file: "css",
    flagged: true,
    plugin: "css-no-custom-media",
    scenario: "@custom-media",
  },
  {
    code: ".custom {\n  @media (--wide) {\n    color: blue;\n  }\n}",
    file: "css",
    flagged: true,
    plugin: "css-no-custom-media",
    scenario: "a custom media reference",
  },
  {
    code: ".range {\n  @media (width >= 800px) {\n    color: blue;\n  }\n}",
    file: "css",
    flagged: false,
    plugin: "css-no-custom-media",
    scenario: "a range query",
  },
  {
    code: "const s = part.charAt(0).toUpperCase() + part.slice(1);",
    file: "plainTs",
    flagged: true,
    plugin: "js-no-plus-string-assembly",
    scenario: "charAt/toUpperCase + slice",
  },
  {
    code: "const total = count + offset;",
    file: "plainTs",
    flagged: false,
    plugin: "js-no-plus-string-assembly",
    scenario: "numeric add",
  },
];

const pluginName = (path) => path.replace(/^.*\//, "").replace(/\.grit$/, "");

const registeredPlugins = () =>
  [
    ...(config.plugins ?? []),
    ...(config.overrides ?? []).flatMap((override) => override.plugins ?? []),
  ].map(pluginName);

const pluginMessage = (plugin) => {
  const source = readFileSync(join(pluginsDir, `${plugin}.grit`), "utf8");
  const match = source.match(/message="(.+?)"\s*[,)]/);

  assert.ok(match, `${plugin}.grit has no message`);

  return match[1];
};

const writeProbe = (probeDir) => {
  const { $schema, ...probeConfig } = config;

  writeFileSync(join(probeDir, "biome.json"), JSON.stringify(probeConfig));
  cpSync(pluginsDir, join(probeDir, "tools/biome/plugins"), {
    filter: (source) => !source.endsWith(".mjs"),
    recursive: true,
  });

  const lines = Object.fromEntries(
    Object.keys(PROBE_FILES).map((file) => [file, []]),
  );
  const ranges = CASES.map((testCase) => {
    const fileLines = lines[testCase.file];
    const start = fileLines.length + 1;

    fileLines.push(...testCase.code.split("\n"), "");

    return { end: fileLines.length - 1, start };
  });

  const written = Object.entries(lines)
    .filter(([, fileLines]) => fileLines.length > 0)
    .map(([file, fileLines]) => {
      const path = join(probeDir, PROBE_FILES[file]);

      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${fileLines.join("\n")}\n`);

      return path;
    });

  return { ranges, written };
};

const lint = (probeDir, paths) => {
  try {
    return execFileSync(
      biomeBin,
      [
        "lint",
        "--reporter=github",
        "--max-diagnostics=none",
        "--vcs-enabled=false",
        ...paths,
      ],
      { cwd: probeDir, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
  } catch (error) {
    return error.stdout ?? "";
  }
};

const pluginDiagnostics = (output) =>
  output
    .split("\n")
    .map((line) =>
      line.match(
        /^::(?:error|warning) title=plugin,file=([^,]+),line=(\d+),.*?::(.*)$/,
      ),
    )
    .filter(Boolean)
    .map(([, file, line, message]) => ({ file, line: Number(line), message }));

describe("Biome handbook plugins", () => {
  const messages = new Map();
  let probeDir = "";
  let diagnostics = [];
  let ranges = [];

  before(() => {
    probeDir = realpathSync(mkdtempSync(join(tmpdir(), "biome-plugins-")));

    for (const plugin of registeredPlugins()) {
      messages.set(plugin, pluginMessage(plugin));
    }

    const probe = writeProbe(probeDir);

    ranges = probe.ranges;
    diagnostics = pluginDiagnostics(lint(probeDir, probe.written));
  });

  after(() => rmSync(probeDir, { force: true, recursive: true }));

  it("has a case to flag and a case to allow for every registered plugin", () => {
    for (const plugin of registeredPlugins()) {
      const pluginCases = CASES.filter(
        (testCase) => testCase.plugin === plugin,
      );

      assert.ok(
        pluginCases.some((testCase) => testCase.flagged),
        `${plugin} has no case it should flag`,
      );
      assert.ok(
        pluginCases.some((testCase) => !testCase.flagged),
        `${plugin} has no case it should allow`,
      );
    }
  });

  for (const [index, testCase] of CASES.entries()) {
    const verb = testCase.flagged ? "flags" : "allows";

    it(`${testCase.plugin} ${verb} ${testCase.scenario}`, () => {
      const { start, end } = ranges[index];
      const probePath = join(probeDir, PROBE_FILES[testCase.file]);
      const pluginsHit = [...messages.entries()]
        .filter(([, message]) =>
          diagnostics.some(
            (diagnostic) =>
              diagnostic.file === probePath &&
              diagnostic.line >= start &&
              diagnostic.line <= end &&
              diagnostic.message === message,
          ),
        )
        .map(([plugin]) => plugin);

      assert.deepEqual(
        pluginsHit,
        testCase.flagged ? [testCase.plugin] : [],
        `${PROBE_FILES[testCase.file]}:${start}\n${testCase.code}`,
      );
    });
  }
});
