# Test coverage — output templates

Slack or chat pastes: [automation-slack-readability.md](../automation-slack-readability.md). Primary output is run summary / PR bodies (GitHub markdown OK).

**Runbook:** [test-coverage.md](../test-coverage.md)

## Run summary (always)

End every automation run with a summary (even when **`max_prs: 0`** gaps shipped). **Final Slack** (`is_final_message: true`) only after [CI follow-up](../test-coverage.md#ci-follow-up-mandatory-when-open_pr) — green required checks on latest commit for each PR opened this run, or fix-budget exhausted.

**TL;DR emoji** ([automation-slack-readability.md](../automation-slack-readability.md)): 🟢 all opened PRs green · 🟡 CI in progress / fix in flight · 🔴 fix budget exhausted or blocked.

- Commits/merged PRs scanned
- **Backlog:** ranked gaps considered (P0–P4 labels)
- **PRs opened:** bullet per PR — `<url>` — theme — priority — **CI** (`green` / `fixing` / `budget exhausted`)
- **Deferred:** gaps not opened (over **`max_prs`**, validation blocked, refactor needed, deprioritized)
- **Next run focus:** one sentence

## Per-PR body (each opened PR)

Title example: `test: cover <behavior> in <area>`

```markdown
## Summary

- **Risk covered:** <user-visible or API contract>
- **Trigger:** merged PR #… / commit … / spec-pair gap

## Tests

- Added/updated: `path/to.spec.ts(x)`
- Layer: util | route | hook | component+PO
- **Convention anchors:** `path/to/anchor.spec.ts(x)` (+ PO if component) — structure copied from these files
- **New patterns introduced:** _None_ (required; if not _None_, PR is invalid — rewrite before merge)

## Why this reduces regression risk

<2–4 bullets: what would break in production without these tests>

## Validation

- [ ] `pnpm test -- …`
- [ ] `pnpm test:changed` / `mise run prep-changed`
- [ ] `pnpm lint:all`
- [ ] `pnpm handbook:check` (mandatory when `src/` or test infra changed — includes handbook-sync on PR CI)

## Out of scope

<what you deliberately did not test and why>
```

Target **`staging`**. Do not merge; do not push to **`main`**.

## If no PRs opened

Use the **Run summary** template with **PRs opened:** `_None_` and clear **Deferred** / deprioritized reasons.