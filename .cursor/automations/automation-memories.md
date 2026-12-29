# Cross-run memory (MEMORIES)

Shared ledger for **scheduled automations** and **interactive agents**: in-flight fixes bots and humans should not duplicate across runs or sessions.

**File:** [MEMORIES.md](./MEMORIES.md) on trunk **`staging`** (committed; not a personal Cursor memory dump).

**Complements** [automation-pr-dedup.md](./automation-pr-dedup.md): GitHub search is authoritative for *open PRs today*; MEMORIES records **stable keys** (Sentry id, GHSA, route cluster) when a run opened a PR or **rejected** a fix so the next run does not re-litigate.

**Cross-run narrative** (long Sentry archaeology in cloud agent store) is **not** policy. For **regressed** issues on a **`release`** that already contains a prior **`Fixes FMD-NEXTJS-*`**, follow [sentry-incident-investigation.md → Post-fix regression](./sentry-incident-investigation.md#post-fix-regression) — attempt repro/E2E in the same run; **`open`** rows block duplicate **fix** PRs, not **test-only** guard PRs.

## When to read

| Audience | Timing |
| -------- | ------ |
| **Automations** (`open_pr` true or optional PR gates) | First turn after [automation-session-start.md](./automation-session-start.md): read **your runbook’s section** in MEMORIES + reconcile (below). |
| **Interactive agents** | Before re-investigating a **critical** bug (data loss, auth, crash, prod regression) or before **`st create`** for that fix; skim **agent** + any section your symptom matches (Grep MEMORIES for route, `FMD-NEXTJS-`, `GHSA-`). |
| **Slack-only automations** | Optional: read only if deferring to an in-flight PR mentioned in the last digest. |

Do **not** load the whole handbook for MEMORIES — read [MEMORIES.md](./MEMORIES.md) (small) and this policy once per run/task.

## When to write

- Add or update a row in the **same PR** that opens the fix (include MEMORIES in the commit).
- **Do not** log scan notes, run history, or CI noise.
- **One row per root cause** — update PR link if you retarget the same key to a new PR after a rejected close.

## Row format (every section)

```markdown
| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
```

| Status | Meaning |
| ------ | ------- |
| `open` | Fix PR open — do not open another for the same **Key**. |
| `rejected` | PR closed without merge — do not re-open unless implicated code **materially changed**. |
| *(delete row)* | PR **merged**, or bug absent in tree, or stale `rejected` (see cleanup). |

**Keys** (unique within section):

| Section | Key examples |
| ------- | ------------- |
| `deep-bug-scan` | `api/crates/membership`, `playback-queue-desync` |
| `sentry-incident` | `FMD-NEXTJS-1K` (short id from issue URL) |
| `weekly-ops` | `GHSA-xxxx-xxxx` |
| `test-coverage` | `src/app/api/foo/route.ts` or theme `playback` + file |
| `nightly-e2e-suite` | `e2e/authenticated-playlist-multi-track.spec.ts` (failing spec path) or theme slug `playback-e2e` + spec |
| `handbook-fallow` | `spec-pair:useReleasePlayback` (cluster slug) |
| `pr-stack-hygiene` | `ci:handbook-sync-check` |
| `agent` | Same as sentry/deep-bug key when a human session opened the PR; free slug otherwise |

## Reconcile (start of run or before new PR)

For each row with status `open` or `rejected` in sections you care about:

1. **`gh pr view <url-or-number> --json state,mergedAt,closedAt`** (or parse PR column).
2. **MERGED** → delete row.
3. **OPEN** → do not open a duplicate fix; note *awaiting #NNN* in Slack/summary.
4. **CLOSED** (not merged) → set **`rejected`**; keep date as first reported unless you add a note in Summary.
5. Bug **gone** on **`origin/staging`** → delete row.

**Cleanup:** Delete **`rejected`** rows older than **30 days** (recorded **Date**). Before deleting, if the rejection was a **wrong approach** (not merely duplicate coverage), ensure [agent-lessons.md](../../docs/handbook/decisions/agent-lessons.md) has a one-line row or the handbook absorbed the invariant.

## Promote to agent-lessons

| MEMORIES event | Also do |
| -------------- | ------- |
| Set status **`rejected`** (closed without merge) | If the **fix strategy** was wrong, add a row to [agent-lessons.md](../../docs/handbook/decisions/agent-lessons.md) in the same PR that records the outcome, or a docs follow-up |
| Same procedural mistake twice (automation or chat) | Patch runbook **Run path** or [automation-session-start.md](./automation-session-start.md); optional lesson row |
| Lesson is now policy | Move text into handbook / [decisions/](../../docs/handbook/decisions/README.md); remove lesson row |

**Do not** copy open-PR rows into agent-lessons — MEMORIES remains the hot ledger.

Automations still run the full [automation-pr-dedup](./automation-pr-dedup.md) checklist before **`st create`**.

## Runbook → MEMORIES section

| Runbook | Section |
| ------- | ------- |
| [deep-bug-scan.md](./deep-bug-scan.md) | `deep-bug-scan` |
| [sentry-incident-investigation.md](./sentry-incident-investigation.md) | `sentry-incident` |
| [morning-production-health-brief.md](./morning-production-health-brief.md) | `sentry-incident` (optional fixes) |
| [weekly-ops-health.md](./weekly-ops-health.md) | `weekly-ops` |
| [test-coverage.md](./test-coverage.md) | `test-coverage` |
| [nightly-e2e-suite.md](./nightly-e2e-suite.md) | `nightly-e2e-suite` |
| [handbook-fallow-drift.md](./handbook-fallow-drift.md) | `handbook-fallow` |
| [pr-stack-hygiene.md](./pr-stack-hygiene.md) | `pr-stack-hygiene` |
| [contact-form-slack-triage.md](./contact-form-slack-triage.md) | `contact-form-triage` |

## Related

- [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents)
- [decisions/agent-lessons.md](../../docs/handbook/decisions/agent-lessons.md) (warm tier — repeat mistakes)
- [create-pr/SKILL.md](../skills/create-pr/SKILL.md) (interactive PR dedup + MEMORIES + lessons)