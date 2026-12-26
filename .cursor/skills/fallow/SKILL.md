---

name: fallow
description: >-
  Optional codebase intelligence via Fallow MCP and CLI. Use for PR audit, dead code
  traces, duplication, health score, guard boundaries, or fallow commands.
---

# Fallow (this repo)

- **MCP:** [`.cursor/mcp.json`](../../.cursor/mcp.json) — use **`fallow`** namespace tools in agent sessions.
- **Config:** [`.fallowrc.jsonc`](../../.fallowrc.jsonc) (zones + `boundaries.calls`; full policy list in [`.fallow/filtermydiscogs-policy.jsonc`](../../.fallow/filtermydiscogs-policy.jsonc) when `rulePacks` is wired — [platform.md → Fallow vs Knip](docs/handbook/platform.md#fallow-vs-knip)). **CI:** **`pnpm knip:ci`** (dead code) + **`pnpm fallow:audit:ci`** (advisory complexity report vs **`origin/staging`**, exit 0). **`pnpm fallow:audit`** for the strict local gate.
- **Full skill + CLI flags:** `node_modules/fallow/skills/fallow/SKILL.md` after **`pnpm install`** — read before non-trivial analysis; resolve flags from `fallow --help`, not memory.
- **Refresh MCP after upgrade:** `pnpm exec fallow setup agent install --harness grok --without guide --without hooks --without skill` (add `--force` if `.cursor/mcp.json` is `mcp_entry_foreign`)

Common: `pnpm fallow:audit`, `pnpm fallow:health`, `fallow dead-code --trace <file>:<export>`.

## Task map

| When the agent is about to… | Run |
| ---------------------------- | --- |
| delete an "unused" export or file | `fallow dead-code --trace <file>:<export>` |
| prove a TypeScript symbol's exact consumers before refactoring | `fallow dead-code --type-aware --symbol-impact <file>:<export-or-class.method>` |
| find how one module reaches another | `fallow trace --path <from> <to>` (Reports `reachable: false` instead of failing when no import path exists; type-only hops are reported, not skipped.) |
| delete an "unused" dependency | `fallow dead-code --trace-dependency <name>` |
| commit or open a PR | `fallow audit --base <ref>` |
| read a diff before approving it | `fallow review --base <ref> --brief` (orientation, never gates: deterministic and always exit 0, unlike the audit row) |
| prioritize refactoring | `fallow health --hotspots --targets` |
| ask who owns code | `fallow health --ownership` |
| check untested-but-reachable code | `fallow health --coverage-gaps` |
| consolidate duplication | `fallow dupes --trace dup:<fingerprint>` |
| find feature flags | `fallow flags` |
| check which architecture rules apply to a file before changing it | `fallow guard <files>` |
| check import cycles or boundary rules after changing code | `fallow architecture` |
| surface security candidates | `fallow security` |
| understand a finding | `fallow explain <issue-type>` |
| scope a monorepo | `--workspace <glob> / --changed-workspaces <ref>` (global flags, prefix any command) |

Changed-file review: `fallow audit --changed-since origin/staging` (`pnpm fallow:audit`) is advisory unless you opt into stricter gating.