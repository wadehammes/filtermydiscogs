---
name: nextjs-agent-skills
description: >-
  When to use Vercel global Next.js skills (dev loop, bundle, performance,
  React/RSC, a11y) with filtermydiscogs handbook precedence. Load for App Router
  pages/layouts, use client boundaries, bundle work, or runtime verify after UI edits.
---

# Next.js agent skills (Vercel global + handbook)

**Canonical styling and TypeScript:** [conventions.md](../../docs/handbook/conventions.md), [typescript-react-guardrails](../typescript-react-guardrails/SKILL.md), [decisions/app-router-and-rendering.md](../../docs/handbook/decisions/app-router-and-rendering.md). **Bundled docs:** `node_modules/next/dist/docs/` — read the page that matches your change.

**Handbook wins** when a global skill suggests Tailwind, generic CSS, barrels, or patterns this repo forbids (CSS Modules + tokens, `definedProps`, no `src/` barrels, mocks in POs, etc.).

## Maintainer setup (once per machine)

Global skills are **not** committed (see root `.gitignore`). Install or refresh:

```bash
mise run agent-skills-install
```

List: `npx skills ls -g`. One-off prompt without install: `npx skills use <id>`.

## Which global skill to load (one per sub-task)

| Situation | Global skill id | Also read |
| --------- | ----------------- | --------- |
| Edited `src/app/**`, layouts, or route UI — confirm runtime (dev server up) | `vercel/next.js@next-dev-loop` | Handbook chapter for the feature; **`pnpm test:changed`** |
| New/changed **`use client`** boundary, parallel server fetches, RSC composition | `vercel-labs/agent-skills@vercel-react-best-practices` | [app-router-and-rendering](../../docs/handbook/decisions/app-router-and-rendering.md) |
| Slow navigation, waterfalls, caching, server latency | `vercel/next.js@next-performance` | [patterns.md](../../docs/handbook/patterns.md) + React Query chapter when client cache involved |
| Large client bundles, heavy imports in client components | `vercel/next.js@next-bundle-optimizer` | `pnpm analyze` ([platform.md](../../docs/handbook/platform.md)); prefer dynamic import per skill, then handbook CSS/component patterns |
| New marketing/landing or broad a11y pass on fresh UI | `vercel-labs/agent-skills@web-design-guidelines` | [components.md](../../docs/handbook/components.md); **ignore Tailwind** — use tokens + Stylelint |
| Deep component tree / network during dev (optional) | `vercel-labs/agent-browser@agent-browser` | Playwright **`pnpm test:e2e`** remains the PR gate |

**Do not** load every row each session — pick the row that matches the current edit.

## Everyday verify rhythm

1. **While iterating:** `pnpm test:changed` after `src/` edits (automatic in handbook rules).
2. **After route/page/layout work:** with **`pnpm dev`** running, follow **`next-dev-loop`** (or `/_next/mcp` + browser) on the affected URL — types/build are not enough.
3. **Before PR-ready / `st ss`:** `pnpm lint:all` (**`tsc --strict`** included) and **`pnpm test:e2e`** (§9) — no separate `auto-type-checking` skill.
4. **New UI components:** [create-component](../create-component/SKILL.md) → **`styling-reviewer`**; add **`next-dev-loop`** only when the change is page-level or routing.

## Pair with project skills

| Project skill | Add global skill when |
| ------------- | --------------------- |
| [create-component](../create-component/SKILL.md) | Page shell or `src/app` segment touched → **next-dev-loop** |
| [typescript-react-guardrails](../typescript-react-guardrails/SKILL.md) | RSC/`use client`/async server data → **vercel-react-best-practices** |
| [pre-merge-review](../pre-merge-review/SKILL.md) | Performance simplify pass on App Router diff → **next-performance** + **vercel-react-best-practices** |
| [handbook-review](../handbook-review/SKILL.md) | Bundle/client-boundary findings → **next-bundle-optimizer** heuristics (fix still must match conventions) |

## Security

`skills.sh` may audit skills (e.g. Snyk). Review flagged items at the URL in the CLI banner before first use on a new machine.