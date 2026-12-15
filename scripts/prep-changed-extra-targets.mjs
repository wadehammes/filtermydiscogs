const readStdin = async () => {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
};

const jestTargets = new Set();

const add = (path) => {
  if (path) {
    jestTargets.add(path);
  }
};

export const resolvePrepChangedExtras = (paths) => {
  let prisma = false;
  let suggestSmokeE2e = false;

  for (const raw of paths) {
    const path = raw.trim();
    if (!path) {
      continue;
    }

    if (
      path.startsWith("prisma/schema.prisma") ||
      path.startsWith("prisma/migrations/")
    ) {
      prisma = true;
    }

    if (
      path.startsWith("e2e/") ||
      path === "playwright.config.ts" ||
      path.startsWith("src/constants/smokeSpecs")
    ) {
      suggestSmokeE2e = true;
    }

    if (
      path.includes("CollectionCommandPalette") ||
      path.includes("collectionCommand") ||
      path.includes("collection-command")
    ) {
      add(
        "src/components/CollectionCommandPalette/CollectionCommandPalette.spec.tsx",
      );
    }

    if (
      path.includes("releasePlayback") ||
      path.includes("ReleasePlayback") ||
      path.includes("GlobalPlaybackDock") ||
      path.includes("playbackYoutube") ||
      path.includes("PlaybackDock")
    ) {
      add("src/context/releasePlayback.context.core.spec.tsx");
      add("src/context/releasePlayback.context.embedConfirm.spec.tsx");
      add("src/components/ReleasePlaybackProvider.component.spec.tsx");
    }
  }

  return {
    jest: [...jestTargets],
    prisma,
    suggestSmokeE2e,
  };
};

import path from "node:path";
import { pathToFileURL } from "node:url";

const invokedAsMain = (() => {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  try {
    return import.meta.url === pathToFileURL(path.resolve(entry)).href;
  } catch {
    return false;
  }
})();

if (invokedAsMain) {
  const text = await readStdin();
  const paths = text.split("\n");
  const result = resolvePrepChangedExtras(paths);
  process.stdout.write(`${JSON.stringify(result)}\n`);
}
