---

name: create-pr
description: >-
  Open or refresh a stacked PR with handbook review, st ss --auto, gh pr
  title/body, then watch CI and fix failures in-session. Use for create/open
  PR, submit stack, @create-pr, or create-pr — always run gh, never paste-only.
---

# Create PR (handbook review → stack → GitHub)

**Non-negotiable:** Execute the workflow with shell + **`gh`**. Do **not** only print a title and description for the user to paste (they expect you to apply it).

Trunk is **`staging`**. Stack rules: [stacked-prs](../stacked-prs/SKILL.md), [`.cursor/rules/gh-stack-always.mdc`](../../.cursor/rules/gh-stack-always.mdc).

## When to use

- User says **create pr**, **open pr**, **submit stack**, **`st ss`**, **`@create-pr`**, or **`/create-pr`**
- After substantive work when they want the branch on GitHub with a filled PR

## Preconditions (same turn, before push)

1. **`st view --json`** — on the intended stack layer; commits present for this concern.
2. **`pnpm lint:all`** must pass — fix failures in the **same turn** before push (see [lint-all-before-finish](../../.cursor/rules/lint-all-before-finish.mdc)).
3. Handbook + README sync if the branch touched **`src/`** (post-work in [handbook-routing](../handbook-routing/SKILL.md)).
4. **`git status`** — intended files committed (`./scripts/git-commit.sh`; user must ask to commit if still uncommitted).
5. **`src/`** or test-infra changes → run **`pnpm handbook:check`** (or at least **`bash scripts/handbook-sync-check.sh origin/staging`**) so CI **Handbook sync** does not fail after open.
6. **MEMORIES + dedup** — Grep [MEMORIES.md](../../.cursor/automations/MEMORIES.md) ([automation-memories.md](../../.cursor/automations/automation-memories.md)); then [automation-pr-dedup.md](../../.cursor/automations/automation-pr-dedup.md) before **`st ss --auto`** on a **new** branch. Defer duplicate fixes; add **`agent`** (or section) row in the same commit when opening a new tracked fix.
7. **Lessons promotion** — Grep [agent-lessons.md](../../docs/handbook/decisions/agent-lessons.md) for the same symptom before re-opening a **rejected** approach. When this PR closes a **`rejected`** MEMORIES row because the **strategy** was wrong, add or update an [agent-lessons.md](../../docs/handbook/decisions/agent-lessons.md) row (or handbook/decision text) in the same commit. Checklist: [agent-lessons.md § Promotion checklist](../../docs/handbook/decisions/agent-lessons.md#how-to-write).

## Workflow

### 1. Handbook review (read-only pass)

Follow **[handbook-review/SKILL.md](../handbook-review/SKILL.md)** on the current branch (no scope args → PR parent base or **`staging`**). Use **`with-reviewers`** when the diff needs **`.cursor/agents/`** reviewers.

- Report = skill **§5** (numbered 🔴 / 🟡 / ⚪).
- **Blocking:** 🔴 items, broken non-negotiables, red biome on changed paths → fix first (user **`go`**), re-run **`pnpm lint:all`**, then continue.
- **🟡 / ⚪:** may proceed if user asked to open now; note follow-ups in PR **Summary**.

### 2. Draft title and body

From **`git log`** + **`git diff $(git merge-base HEAD <base>)...HEAD`** (+ uncommitted if any):

| Field                  | Guidance                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| **Title**              | One line: outcome + scope; optional parenthetical (`Sentry …`, issue id)                          |
| **Summary**            | 2–5 bullets: why, user-visible behavior, key files/routes                                         |
| **Test plan**          | Checklist: **`pnpm lint:all`**, **`pnpm handbook:check`**, targeted Jest/e2e, manual deploy steps |
| **Sentry / incidents** | Link issue URL + id when this branch fixes one                                                    |

Use a HEREDOC for **`gh`** body (see step 4).

### 3. Push and open stack PRs

```bash
st ss --auto
```

- Creates or updates PRs for the stack; uses branch names if titles are still placeholders.
- If push is blocked locally (hooks), tell the user; still run **`gh pr edit`** when a PR already exists after they push.

Confirm PR exists:

```bash
gh pr view --json number,url,title,baseRefName,headRefName
pnpm verify:pr-head
```

**`pnpm verify:pr-head`** must pass before you call the PR ready (open PR head + commit list match **`origin/<branch>`**). Re-run **`st ss --auto`** / push if it fails.

### 4. Set title and description on GitHub (**required**)

**Always** apply title/body with **`gh`** — never stop at “here’s copy for the PR”.

```bash
gh pr edit <number> \
  --title "Your title" \
  --body "$(cat <<'EOF'
## Summary
- …

## Test plan
- [x] pnpm lint:all
- [ ] …
EOF
)"
```

**Assign maintainer** (automations: mandatory; interactive: default on):

```bash
gh pr edit <number> --add-assignee wadehammes
```

Policy and multi-PR repeats: [automation-pr-dedup.md → After open or update](../../.cursor/automations/automation-pr-dedup.md#after-open-or-update-automations--assign-maintainer).

If there is **no PR** after **`st ss --auto`** (rare):

```bash
git push -u origin HEAD   # if needed
gh pr create --base staging --title "…" --assignee wadehammes --body "$(cat <<'EOF'
…
EOF
)"
```

Capture **`number`**, **`url`**, and **`headRefName`** for step 5.

### 5. Watch CI and fix (same session — do not stop at open)

**create-pr is not done** when the PR exists. Keep working until **required checks** on GitHub finish (**pass**) or you are **blocked** (needs user secret/dashboard action). After the PR exists, also read GitHub **Bugbot** review comments, verify each finding, and implement confirmed ones ([automation-session-start.md → Bugbot PR comments](../../automations/automation-session-start.md#bugbot-pr-comments-mandatory-after-every-opened-pr)).

```bash
gh pr checks <number> --watch --fail-fast
```

- **`--fail-fast`**: stop watching on first failure so you can diagnose immediately.
- Exit **0** = green; **1** = failed check; **8** = still pending when watch ends — run **`gh pr checks <number>`** once more; if still pending, say which checks are in flight and **`Await`** / poll again in the same session when reasonable.
- If **`Unit gates`** or **`E2E smoke`** never appear on a stacked PR, they are not queued. Confirm [platform.md → Continuous integration](../../docs/handbook/platform.md#continuous-integration); do not wait indefinitely.

**On failure:**

```bash
gh pr checks <number>
gh run list --branch <headRefName> --limit 5 --json databaseId,conclusion,displayTitle,workflowName
gh run view <run-id> --log-failed
```

Use log job names (e.g. **Unit gates**, **E2E smoke**, **Handbook sync vs staging**) — do not re-read whole handbook chapters; fix from stderr + **`git diff`**.

| Typical CI failure | Agent action |
| ------------------ | ------------- |
| **Handbook sync vs staging** | Add/update suggested **`docs/handbook/*.md`** (or run **`handbook-sync-check.sh`** locally); commit; push; re-watch |
| **Biome / tsc / Knip / Jest** in Unit gates | Reproduce from log; **`pnpm lint:all`** or targeted test; fix; push; re-watch |
| **E2E smoke** | Read failed spec from log; fix or run **`pnpm test:e2e:smoke:ci`** locally when feasible |

Loop: **fix → `./scripts/git-commit.sh` → push → `gh pr checks <number> --watch --fail-fast`** until green.

Optional: launch **ci-investigator** subagent only when the log is unclear after one **`--log-failed`** pass.

**Do not** end with only “CI is running” if checks were red and fixable without the user.

### 6. Final reply

- PR link
- CI outcome (**green** / what you fixed and re-pushed / what is still pending)
- One-line handbook review outcome (clean / N low findings noted in body)
- Anything only the user can do (push if hooks blocked locally, secrets, Sentry after deploy)

## Do not

- Paste-only title/description without **`gh pr edit`** / **`gh pr create`**
- **`git checkout -b`** for stack work; use **`st`**
- Skip **`pnpm lint:all`** before saying the PR is ready
- Stop after **`gh pr edit`** while CI is still running or failed without attempting fix + **`gh pr checks --watch`**
- **`st view`** without **`--json`**
- Force-push **`staging`** / **`main`** unless the user explicitly asks

## Related

- **`/handbook-review`** — review-only; create-pr **includes** it then ships
- **`mise run pr-prep`** — optional heavier gate before step 3
- User rule **creating-pull-requests** — parallel **`git status`**, **`git diff`**, **`gh pr view`** at start of step 2
