import type { AxeResults, Result } from "axe-core";

const logViolation = (violation: Result) => {
  const selector = violation.nodes[0]?.target?.join(", ") ?? "(no selector)";

  console.groupCollapsed(
    `%c[axe] ${violation.impact ?? "unknown"} — ${violation.help}`,
    "color: #c41e3a; font-weight: bold;",
  );
  console.log(violation.helpUrl);
  console.log(`Rule: ${violation.id} (${violation.nodes.length} node(s))`);
  console.log(`Example: ${selector}`);
  console.log(violation.nodes);
  console.groupEnd();
};

const logAxeResults = (results: AxeResults) => {
  if (results.violations.length === 0) {
    return;
  }

  console.log(
    `%c[axe dev] ${results.violations.length} violation rule(s) on ${document.location.pathname}`,
    "color: #c41e3a; font-weight: bold;",
  );

  for (const violation of results.violations) {
    logViolation(violation);
  }
};

type AxeCoreRun = (
  context?: Element | Document,
  options?: unknown,
) => Promise<AxeResults>;

export const startAxeDevScanner = (debounceMs: number): (() => void) => {
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let runAxe: AxeCoreRun | undefined;
  let cancelled = false;
  let observer: MutationObserver | undefined;
  let scanTail: Promise<void> = Promise.resolve();

  const enqueueScan = () => {
    if (!runAxe) {
      return;
    }

    scanTail = scanTail.then(async () => {
      if (!runAxe || cancelled) {
        return;
      }

      try {
        const results = await runAxe(document);
        logAxeResults(results);
      } catch (error: unknown) {
        console.error("[axe dev] scan failed", error);
      }
    });
  };

  const flushScan = () => {
    if (!runAxe) {
      return;
    }

    const schedule = () => {
      enqueueScan();
    };

    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(schedule, { timeout: debounceMs * 2 });
    } else {
      schedule();
    }
  };

  const scheduleScan = () => {
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(flushScan, debounceMs);
  };

  void import("axe-core").then((axeModule) => {
    if (cancelled) {
      return;
    }

    const axe = axeModule.default ?? axeModule;
    runAxe = axe.run.bind(axe) as AxeCoreRun;

    observer = new MutationObserver(scheduleScan);
    observer.observe(document.documentElement, {
      attributes: true,
      childList: true,
      subtree: true,
    });

    scheduleScan();
  });

  return () => {
    cancelled = true;
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
    }
    observer?.disconnect();
  };
};
