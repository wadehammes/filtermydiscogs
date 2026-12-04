# Git hooks (optional local install)

Tracked hooks for contributors who want Git itself to enforce the same rules as Cursor agents — especially when you commit from **Herdr**, **Zed**, or a plain terminal (Cursor `stop` hooks do not run there).

## Enable

From the repo root:

```bash
git config core.hooksPath .githooks
chmod +x .githooks/* scripts/prep-push.sh scripts/prep-changed.sh scripts/list-changed-paths.sh
```

`scripts/git-commit.sh` already enables this hook path for agent commits.

## Hooks

| Hook         | Purpose                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------- |
| `commit-msg` | Rejects messages containing `Co-authored-by:` trailers                                    |
| `pre-push`   | Runs [`scripts/prep-push.sh`](../scripts/prep-push.sh) (Biome changed + path-aware tests) |

### Pre-push controls

| Variable               | Effect                                                        |
| ---------------------- | ------------------------------------------------------------- |
| `SKIP_PREPUSH=1`       | Skip all pre-push gates (WIP pushes)                          |
| `PREPUSH_FULL=1`       | Run **`mise run pr-prep`** instead of the fast path           |
| `PREPUSH_SMOKE=1`      | When e2e-related files changed, run **`pnpm test:e2e:smoke`** |
| `SKIP_PREPUSH_FETCH=1` | Do not **`git fetch origin staging`** before gates            |

## Shell helpers (Herdr / Zed)

Source once per shell tab:

```bash
source scripts/dev-shell-aliases.sh
```

Then use **`fmd_ritual --push`**, **`fmd_prep`**, **`fmd_hygiene`**, **`fmd_weekly_ops`**. See [platform.md → Herdr and Zed](../docs/handbook/platform.md#herdr-and-zed-maintainer-workflow).
