---

name: create-pr
description: >-
  Open or refresh a stacked PR with handbook review, st ss --auto, and gh pr
  title/body. Use when the user asks to create a PR, open a PR, submit the
  stack, @create-pr, or create-pr after feature work — always run gh, never
  paste-only title/description.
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
5. **Open PR dedup** — before **`st ss --auto`** on a **new** branch, follow [`.cursor/automations/automation-pr-dedup.md`](../../.cursor/automations/automation-pr-dedup.md): search open PRs to **`staging`**; defer or comment instead of duplicating the same fix.

## Workflow

### 1. Handbook review (read-only pass)

Follow **[`.cursor/commands/handbook-review.md`](../../.cursor/commands/handbook-review.md)** on the current branch (no args → PR parent base or **`staging`**).

- Report findings in chat (grouped by file, handbook links, linters section).
- **Blocking:** wrong behavior, missing tests, broken non-negotiables, red biome/tsc on changed paths → **fix first** (user **`go`** or explicit fix request), re-run **`pnpm lint:all`**, then continue.
- **Low / optional:** may proceed to PR if user asked to open now; note follow-ups in the PR **Summary**.

Optional: spawn matching **`.cursor/agents/*-reviewer`** subagents when the diff touches their areas (same table as handbook-review).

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
```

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

Return the **PR URL** in the final reply.

### 5. Final reply

- PR link
- One-line handbook review outcome (clean / N low findings noted in body)
- Anything the user must do locally (push if blocked, resolve Sentry after deploy)

## Do not

- Paste-only title/description without **`gh pr edit`** / **`gh pr create`**
- **`git checkout -b`** for stack work; use **`st`**
- Skip **`pnpm lint:all`** before saying the PR is ready
- **`st view`** without **`--json`**
- Force-push **`staging`** / **`main`** unless the user explicitly asks

## Related

- **`/handbook-review`** — review-only; create-pr **includes** it then ships
- **`mise run pr-prep`** — optional heavier gate before step 3
- User rule **creating-pull-requests** — parallel **`git status`**, **`git diff`**, **`gh pr view`** at start of step 2
