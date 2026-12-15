import path from "node:path";
import { pathToFileURL } from "node:url";

const RELEASE_TAG_PATTERN =
  /^v(20\d{2})\.(0[1-9]|1[0-2])\.(0[1-9]|[12]\d|3[01])(?:\.([1-9]\d*))?$/;

const ET_TIMEZONE = "America/New_York";

export const isValidReleaseTagFormat = (tag) => RELEASE_TAG_PATTERN.test(tag);

export const getReleaseCalendarDateEt = (now = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: ET_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const read = (type) => {
    const value = parts.find((part) => part.type === type)?.value;
    if (value === undefined) {
      throw new Error(`Missing ${type} in ET date parts`);
    }
    return Number(value);
  };

  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
  };
};

export const formatReleaseTagDatePrefix = (date) =>
  `v${date.year}.${String(date.month).padStart(2, "0")}.${String(date.day).padStart(2, "0")}`;

export const resolveNextReleaseTag = (existingTags, date) => {
  const base = formatReleaseTagDatePrefix(date);
  const baseExists = existingTags.includes(base);
  const suffixPrefix = `${base}.`;

  let maxSuffix = 0;
  for (const tag of existingTags) {
    if (!tag.startsWith(suffixPrefix)) {
      continue;
    }
    const suffixPart = tag.slice(suffixPrefix.length);
    if (!/^\d+$/.test(suffixPart)) {
      continue;
    }
    maxSuffix = Math.max(maxSuffix, Number(suffixPart));
  }

  if (!baseExists && maxSuffix === 0) {
    return base;
  }

  return `${base}.${maxSuffix + 1}`;
};

export const assertValidReleaseTagFormat = (tag) => {
  if (!isValidReleaseTagFormat(tag)) {
    throw new Error(
      `Invalid release tag "${tag}". Use vYYYY.MM.DD (first release that ET day) or vYYYY.MM.DD.N (N = 1, 2, … for later same-day releases).`,
    );
  }
};

const readTagListFromEnv = () => {
  const raw = process.env.RELEASE_TAG_LIST ?? "";
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
};

const runCli = () => {
  const [command, tagArg] = process.argv.slice(2);

  if (command === "validate") {
    if (!tagArg) {
      console.error("usage: releaseTag.mjs validate <tag>");
      process.exit(1);
    }
    try {
      assertValidReleaseTagFormat(tagArg);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    }
    return;
  }

  if (command === "next") {
    const tags = readTagListFromEnv();
    const next = resolveNextReleaseTag(tags, getReleaseCalendarDateEt());
    process.stdout.write(`${next}\n`);
    return;
  }

  console.error(
    "usage: releaseTag.mjs validate <tag> | next (RELEASE_TAG_LIST env)",
  );
  process.exit(1);
};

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
  runCli();
}
