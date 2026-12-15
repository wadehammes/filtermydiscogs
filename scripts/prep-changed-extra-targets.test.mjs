import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { resolvePrepChangedExtras } from "./prep-changed-extra-targets.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

describe("resolvePrepChangedExtras", () => {
  it("flags prisma when schema changes", () => {
    const r = resolvePrepChangedExtras(["prisma/schema.prisma"]);
    assert.equal(r.prisma, true);
    assert.deepEqual(r.jest, []);
  });

  it("adds collection command palette spec for Ask paths", () => {
    const r = resolvePrepChangedExtras([
      "src/utils/collectionCommandIntent.ts",
    ]);
    assert.ok(
      r.jest.includes(
        "src/components/CollectionCommandPalette/CollectionCommandPalette.spec.tsx",
      ),
    );
  });

  it("adds playback context specs for playback paths", () => {
    const r = resolvePrepChangedExtras([
      "src/hooks/useReleasePlaybackYoutubeEmbed.hook.ts",
    ]);
    assert.ok(
      r.jest.includes("src/context/releasePlayback.context.core.spec.tsx"),
    );
  });

  it("suggests smoke e2e when e2e tree changes", () => {
    const r = resolvePrepChangedExtras(["e2e/collection.spec.ts"]);
    assert.equal(r.suggestSmokeE2e, true);
  });

  it("CLI runs when argv uses a relative script path", () => {
    const result = spawnSync(
      process.execPath,
      ["scripts/prep-changed-extra-targets.mjs"],
      {
        cwd: repoRoot,
        encoding: "utf8",
        input: "prisma/schema.prisma\n",
      },
    );
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const payload = JSON.parse(result.stdout.trim());
    assert.equal(payload.prisma, true);
  });
});
