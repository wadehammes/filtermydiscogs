# Project skills (Cursor)

Short task checklists; **`docs/handbook/`** stays canonical. Load **one** skill when **`docs/handbook/llms.md`** routes there — not the whole table every session.

**Session start:** [handbook-routing](./handbook-routing/SKILL.md) → **llms.md** rows → optional skill below.

| Skill                                                                 | When                                                       |
| --------------------------------------------------------------------- | ---------------------------------------------------------- |
| [handbook-routing](./handbook-routing/SKILL.md)                       | Start of substantive work — which chapter to read          |
| [handbook-review](./handbook-review/SKILL.md)                           | Read-only diff vs handbook (`/handbook-review`, create-pr, pre-merge) |
| [pre-merge-review](./pre-merge-review/SKILL.md)                       | Simplify + Bugbot + security + handbook-review before commit/PR |
| [typescript-react-guardrails](./typescript-react-guardrails/SKILL.md) | TS/TSX style, props, Link, classNames                      |
| [nextjs-agent-skills](./nextjs-agent-skills/SKILL.md)                 | Vercel global Next skills (dev loop, bundle, perf, RSC) + handbook precedence |
| [hook-feature-specs](./hook-feature-specs/SKILL.md)                   | `src/hooks/*.hook.spec`, TDD, `api.*` mocks                |
| [component-and-po-specs](./component-and-po-specs/SKILL.md)           | Component/context specs, POs, TestProviders                |
| [factories](./factories/SKILL.md)                                     | Test data from `src/tests/factories`                       |
| [api-routes](./api-routes/SKILL.md)                                   | `src/app/api/**` handlers                                  |
| [prisma-and-migrations](./prisma-and-migrations/SKILL.md)             | `prisma/schema.prisma`, migrate, generate                  |
| [react-query-hooks](./react-query-hooks/SKILL.md)                     | `queries/` / `mutations/` hook files                       |
| [scaffold-components](./scaffold-components/SKILL.md)                 | New components — `pnpm scaffold`                           |
| [create-component](./create-component/SKILL.md)                       | New section/UI — reuse vs extend vs scaffold + reviewer    |
| [stacked-prs](./stacked-prs/SKILL.md)                                 | `st` / gh-stack into `staging`                             |
| [create-pr](./create-pr/SKILL.md)                                     | Handbook review + `st ss --auto` + `gh pr edit` title/body |
| [pre-merge-review](./pre-merge-review/SKILL.md)                       | Simplify + Bugbot + security + **handbook-review** before commit/PR |
| [fallow](./fallow/SKILL.md)                                           | Fallow MCP / CLI                                           |
| [sentry](./sentry/SKILL.md)                                           | Sentry MCP — issue search, triage, resolve                 |
| [resend](./resend/SKILL.md)                                           | Resend MCP, env vars, `pnpm email:send:test`               |
| [ops-health-check](./ops-health-check/SKILL.md)                       | **npm/Dependabot** — `mise run ops-health`; not daily prod digest |
| [production-health-check](./production-health-check/SKILL.md)         | **Prod** Sentry + Vercel traffic/CWV — not `pnpm audit`         |
| [filters-and-jotai](./filters-and-jotai/SKILL.md)                     | Filters, saved views, facet UI                             |
| [overlays-and-base-ui](./overlays-and-base-ui/SKILL.md)               | Dialogs, Select, menus, portals                            |
| [crates-and-membership](./crates-and-membership/SKILL.md)             | Crates, drawer, public crate                               |
| [release-playback](./release-playback/SKILL.md)                       | Mini player, queue, embed                                  |
| [oauth-and-session](./oauth-and-session/SKILL.md)                     | Login, cookies, OAuth routes                               |

Glob rules: [`.cursor/rules/`](../rules/). Hooks: [`.cursor/hooks/README.md`](../hooks/README.md). Slash: **`/handbook-review`** → [@handbook-review](./handbook-review/SKILL.md); **`/pre-merge-review`** → [@pre-merge-review](./pre-merge-review/SKILL.md); **`/create-pr`** → [@create-pr](./create-pr/SKILL.md).
