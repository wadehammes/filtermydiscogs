# Cursor scheduled automations (git source of truth)

Policy lives in **`*.md` runbooks** here. The Cursor **Instructions** field is set **once** per automation and never updated when policy changes.

## Cursor Instructions (immutable)

Paste this into each automation’s **Instructions** UI (only the filename changes):

```markdown
Before any substantive work: read the entire file `.cursor/automations/<runbook>.md` in the cloned repository and follow it exactly. Obey repo workspace rules. Configured actions (Slack, open PR, etc.) set delivery channel only.
```

| Cursor UI | Repo |
| --------- | ---- |
| Repo `wadehammes/filtermydiscogs`, branch **`staging`**, schedule, actions, MCP | Edit the matching **`<runbook>.md`** (and linked shared files) |

Index: [agent-workflow.md → Cursor automations](../../docs/handbook/agent-workflow.md#cursor-automations-scheduled-agents).

## Shared satellites (linked from runbooks — not pasted in UI)

- [automation-session-start.md](./automation-session-start.md)
- [automation-pr-dedup.md](./automation-pr-dedup.md)
- [automation-trigger-scope.md](./automation-trigger-scope.md)
- [automation-model-tier.md](./automation-model-tier.md)
- [maintainer-locale.md](./maintainer-locale.md)
- [templates/](./templates/)