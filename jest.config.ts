import type { Config } from "@jest/types";
import nextJest from "next/jest.js";

const customJestConfig: Config.InitialOptions = {
  moduleDirectories: ["node_modules", "<rootDir>"],
  setupFiles: [
    "<rootDir>/.jest/setEnvVars.ts",
    "<rootDir>/.jest/mswPolyfills.ts",
  ],
  setupFilesAfterEnv: [
    "<rootDir>/.jest/patchFetchForRelativeUrls.ts",
    "<rootDir>/.jest/setupTests.ts",
    "<rootDir>/.jest/setupMswForApiSpecs.ts",
  ],
  testEnvironment: "jest-fixed-jsdom",
  testEnvironmentOptions: {
    url: "http://localhost/",
  },
  testPathIgnorePatterns: [
    "<rootDir>/.next/",
    "<rootDir>/node_modules/",
    "<rootDir>/e2e/",
  ],
  transformIgnorePatterns: [
    "<rootDir>/node_modules/(?!\\.pnpm/)(?!jest-dom|@svgr|@faker-js/faker|jotai|@tanstack/react-table|@tanstack/table-core|@tanstack/charts|d3-shape|msw|@msw|@mswjs|rettime|until-async|outvariant|is-node-process|strict-event-emitter|@open-draft|cookie|headers-polyfill|tough-cookie|react-email|domutils|htmlparser2|html-to-text|css-select|domhandler|domelementtype|entities|@prisma/orm-postgres)",
  ],
  verbose: false,
  workerIdleMemoryLimit: "512MB",
};

const createJestConfig = nextJest({ dir: "./" })(customJestConfig);

export default async () => {
  const jestConfig = await createJestConfig();

  const moduleNameMapper = {
    "\\.svg$": "<rootDir>/.jest/__mocks__/svg.js",
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
    "^@prisma/orm-postgres/orm-client$":
      "<rootDir>/.jest/__mocks__/prismaOrmClient.js",
    "^@prisma/orm-postgres/runtime$":
      "<rootDir>/.jest/__mocks__/prismaOrmPostgresRuntime.js",
    "^@prisma/orm-postgres/static$":
      "<rootDir>/.jest/__mocks__/prismaOrmPostgresStatic.js",
    ...jestConfig.moduleNameMapper,
    "^@tanstack/charts/react/tooltip$":
      "<rootDir>/.jest/__mocks__/tanstackChartsReactTooltip.js",
    "^@tanstack/charts/motion$":
      "<rootDir>/.jest/__mocks__/tanstackChartsMotion.js",
    "^@tanstack/charts/polar$":
      "<rootDir>/.jest/__mocks__/tanstackChartsPolar.js",
    "^@tanstack/charts/scales/band$":
      "<rootDir>/.jest/__mocks__/tanstackChartsScalesBand.js",
    "^@tanstack/charts/scales/linear$":
      "<rootDir>/.jest/__mocks__/tanstackChartsScalesLinear.js",
    "^@tanstack/charts/scales/point$":
      "<rootDir>/.jest/__mocks__/tanstackChartsScalesPoint.js",
    "^@tanstack/charts/tooltip$":
      "<rootDir>/.jest/__mocks__/tanstackChartsTooltip.js",
    "^@tanstack/charts$": "<rootDir>/.jest/__mocks__/tanstackChartsCore.js",
    "^d3-shape$": "<rootDir>/.jest/__mocks__/d3ShapeCharts.js",
    "^src/(.*)$": "<rootDir>/src/$1",
    "^test-utils$": "<rootDir>/src/tests/utils/test-utils.tsx",
  };

  return {
    ...jestConfig,
    moduleNameMapper,
    testPathIgnorePatterns: [
      ...(jestConfig.testPathIgnorePatterns ?? []),
      "<rootDir>/scripts/.*\\.(test|spec)\\.mjs$",
    ],
    testTimeout: 20000,
    collectCoverageFrom: ["src/**/*.ts", "src/**/*.tsx"],
    coveragePathIgnorePatterns: [
      "\\.d\\.ts$",
      "\\.spec\\.tsx?$",
      "\\.hook\\.spec\\.helpers\\.ts$",
      "\\.spec\\.harness\\.tsx$",
      "\\.po\\.tsx$",
      "__mocks__",
      "src/tests/",
      "src/proxy\\.ts$",
      "src/instrumentation\\.ts$",
      "src/instrumentation-client\\.ts$",
    ],
    coverageDirectory: "coverage",
    coverageReporters: ["text-summary", "lcov", "json-summary"],
    coverageThreshold: {
      global: {
        statements: 81,
        branches: 70,
        functions: 77,
        lines: 80,
      },
    },
  };
};
