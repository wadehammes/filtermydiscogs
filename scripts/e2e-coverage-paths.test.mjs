import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  normalizeE2eCoverageSourcePath,
  shouldIncludeE2eCoverageEntry,
  shouldIncludeE2eCoverageSource,
} from "./e2e-coverage-paths.mjs";

describe("e2e coverage paths", () => {
  it("when a Turbopack source path includes a bundle prefix, strips it to src/", () => {
    assert.equal(
      normalizeE2eCoverageSourcePath("_N_E/src/components/Login.tsx"),
      "src/components/Login.tsx",
    );
    assert.equal(
      normalizeE2eCoverageSourcePath(
        "webpack://_N_E/./src/app/collection/page.tsx",
      ),
      "src/app/collection/page.tsx",
    );
  });

  it("when a source file is collected app code, keeps it", () => {
    assert.equal(
      shouldIncludeE2eCoverageSource(
        "src/components/Login/Login.component.tsx",
      ),
      true,
    );
    assert.equal(
      shouldIncludeE2eCoverageSource("src/app/api/auth/check/route.ts"),
      true,
    );
  });

  it("when a source file is a spec, factory, or bootstrap entry, drops it", () => {
    assert.equal(
      shouldIncludeE2eCoverageSource("src/components/Login.spec.tsx"),
      false,
    );
    assert.equal(
      shouldIncludeE2eCoverageSource("src/tests/factories/release.factory.ts"),
      false,
    );
    assert.equal(shouldIncludeE2eCoverageSource("src/proxy.ts"), false);
    assert.equal(
      shouldIncludeE2eCoverageSource("src/instrumentation.ts"),
      false,
    );
    assert.equal(
      shouldIncludeE2eCoverageSource("src/lib/axe/runAxeDevScanner.client.ts"),
      false,
    );
    assert.equal(
      shouldIncludeE2eCoverageSource("node_modules/next/dist/client.js"),
      false,
    );
    assert.equal(
      shouldIncludeE2eCoverageSource("src/ai/anthropic-ai/constants.ts"),
      false,
    );
  });

  it("when a coverage entry is a Next browser or server bundle, keeps it", () => {
    assert.equal(
      shouldIncludeE2eCoverageEntry(
        "http://localhost:6767/_next/static/chunks/app.js",
      ),
      true,
    );
    assert.equal(
      shouldIncludeE2eCoverageEntry(
        "file:///agent/repos/filtermydiscogs/.next/server/app/collection/page.js",
      ),
      true,
    );
  });

  it("when a coverage entry is a manifest, dependency, or unrelated URL, drops it", () => {
    assert.equal(
      shouldIncludeE2eCoverageEntry(
        "file:///agent/repos/filtermydiscogs/.next/server/app/collection/page.js.manifest.js",
      ),
      false,
    );
    assert.equal(
      shouldIncludeE2eCoverageEntry(
        "http://localhost:6767/_next/static/chunks/node_modules_react.js",
      ),
      false,
    );
    assert.equal(
      shouldIncludeE2eCoverageEntry("https://www.youtube.com/iframe_api"),
      false,
    );
  });
});
