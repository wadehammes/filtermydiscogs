# Deep bug scan — tracked findings

**Do not** log run history or scan notes here. Only bugs with an **open** or **rejected** fix PR.

| Date (ET) | Bug (one line: location + root cause) | PR | Status |
| --------- | --------------------------------------- | --- | ------ |

**Status values:** `open` · `rejected` (PR closed without merge — do not re-open unless code materially changed) · delete row when PR merged or bug no longer present.

**Cleanup:** Delete `rejected` rows older than **30 days**. Before each run, reconcile open PRs via `gh pr view`.