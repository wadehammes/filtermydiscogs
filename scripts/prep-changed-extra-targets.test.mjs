import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePrepChangedExtras } from "./prep-changed-extra-targets.mjs";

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
});
