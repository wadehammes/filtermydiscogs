---

name: resend
description: >-
  Resend MCP and app email env for filtermydiscogs — deliverability, templates,
  and local send smoke tests. Use when working on transactional email or Resend MCP.
---

# Resend (this repo)

- **MCP:** Hosted server in [`.cursor/mcp.json`](../../.cursor/mcp.json) (`https://mcp.resend.com/mcp`). OAuth once in Cursor desktop (**Settings → MCP → resend**), or **`/add-plugin resend`** for the official plugin + Resend skills.
- **App env:** [platform.md → Environment variables](../../docs/handbook/platform.md) — `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_REPLY_TO`.
- **Local smoke:** `pnpm email:send:test`
- **Templates / routes:** [components-features.md → Transactional email](../../docs/handbook/components-features.md) (React Email under `src/components/Email/`).

Do not load this skill for unrelated UI work — route via **llms.md** only when email, deliverability, or Resend MCP is in scope.