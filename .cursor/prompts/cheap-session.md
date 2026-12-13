# Cheap agent session (optional overrides)

**Default is automatic:** [session-handbook-routing.sh](../hooks/session-handbook-routing.sh) on **sessionStart** + [filtermydiscogs-handbook.mdc](../rules/filtermydiscogs-handbook.mdc). Maintainer: [maintainer-cursor-settings.md](./maintainer-cursor-settings.md) (User Rules + default model). No paste required for normal work.

Use the blocks below only to **tighten scope** (single path, investigation-only, skip e2e until PR-ready). Reference: [agent-workflow.md → Context efficiency](../../docs/handbook/agent-workflow.md#context-efficiency-tokens). Automations: [automation-model-tier.md](../automations/automation-model-tier.md).

## Model pick (interactive IDE)

| Task | Model |
| ---- | ----- |
| Single-file fix, CSS, copy, obvious test update | Fast / Composer-class |
| New hook, API route, playback, auth, cross-module refactor | Default or higher reasoning |
| “Read the whole app and redesign” | Split the task first — then fast per slice |

**New chat** when you change stack layer, feature area, or the thread is long. Attach only `@` paths you need.

## Universal footer (append to any task)

```text
Token budget: Grep/Glob before Read. One llms.md row + one llms-tasks section max — do not load conventions.md or patterns.md whole. Read each routed handbook chapter once. git diff -U20 from merge-base for review. st view --json once; no handbook-review unless I ask. Finish: lint:all + test:changed only unless I said e2e.
```

## Quick fix (≤1 file)

```text
Scope: <path> only. Goal: <one sentence>. Out of scope: everything else.

Stack: st view --json; stay on current branch unless I said new layer.

Token budget: Grep before Read. No full handbook chapters. No subagent reviewers unless I ask.

Deliverable: minimal diff + which checks you ran.
```

## Feature / stack layer

```text
Goal: <one reviewable concern for this PR layer>.
Files likely touched: <paths or area, e.g. src/hooks/useFoo, e2e/foo.spec.ts>.
Handbook: non-negotiables digest + llms.md row "<Task or question>" only; llms-tasks one section if needed.

Stack: st view --json; st add only if I said new layer. Commit only if I ask.

Token budget: chapter once per topic; skills only when llms routes there. No parallel explore of src/.

Finish (if src/ changes): handbook section headings verified or updated; lint:all; test:changed. pnpm test:e2e only when I say PR-ready or behavior is user-facing/cross-cutting.
```

## Investigation only (no code)

```text
Question: <…>. Answer from grep + targeted reads — max 3 files before summarizing.

Do not implement. Do not load conventions.md/patterns.md. Cite paths as startLine:endLine:filepath.
```

## Cloud automations

Do **not** use this file as automation Instructions. Use the runbook bootstrap + [automation-session-start.md](../automations/automation-session-start.md). Model: Digest / Ops / Fix per [automation-model-tier.md](../automations/automation-model-tier.md).

```text
Token budget (same as interactive): Grep/diff before Read. Assigned runbook **Run path** once — no re-read whole runbook or other automations each turn. Handbook: one subsection when editing src/, not whole chapters. git diff -U20 on touched paths.
```