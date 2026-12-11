# Non-negotiables

Digest for substantive work and agents; [conventions → Non-negotiables](conventions.md#non-negotiables-substantive-work-and-agents) is authoritative. Read **before** the first edit, then [llms.md](llms.md) core table rows; use [llms-tasks.md](llms-tasks.md) for granular tasks. Humans: [for-humans.md](for-humans.md).

**Trunk vs new edits:** Tables below are the **target** for new/rewritten code. CI and Cursor **`enforce-handbook-edit`** block only **new** handbook violations you introduce (not every legacy file on trunk). Open gaps: [tracked-discrepancies.md](tracked-discrepancies.md) ([#1606](https://github.com/wadehammes/filtermydiscogs/issues/1606)). Do not widen PR scope to “fix all of trunk” unless the issue owns it.

Applies to new/rewritten code unless noted.

## Branches and PRs

**Agents:** **`st view --json`** before edits; **`st add`** / **`st init`** / **`st create`** — never **`git checkout -b`**.

| Always | Never | Details |
| ------ | ----- | ------- |
| **`st`** / gh-stack into **`staging`**; plan layers before coding | Parallel **`git checkout -b …`** off **`staging`** for multi-theme or stacked work | [conventions §8](conventions.md#non-negotiables-substantive-work-and-agents), [platform.md → Stacked pull requests](platform.md#stacked-pull-requests-st) |
| **`st init`** / **`st create`** (even single-layer), **`st add`**, **`./scripts/git-commit.sh`**, **`st sync`**, **`st view --json`**, **`st ss --auto`** | Raw **`git commit`** in agent sessions (blocked by hooks) | [`.cursor/skills/stacked-prs/SKILL.md`](../../.cursor/skills/stacked-prs/SKILL.md) |
| One reviewable concern per stack layer | Unrelated themes in one branch | [platform.md → Stacked pull requests](platform.md#stacked-pull-requests-st) |

## Tests

| Always | Never | Details |
| ------ | ----- | ------- |
| TDD for new behavior; **`route.spec.ts`** per **`src/app/api/**`** handler | Prod-first; MSW-only server coverage | [TDD](conventions.md#test-driven-development-tdd), [api-routes#testing-routes](api-routes.md#testing-routes) |
| Prisma mocks: factories + **`ormSelectRow`**; explicit **`Models.*`** row types | **`as unknown as`** in specs; **`Pick`/`Omit`** row types | [factories#prisma--orm-row-factories](factories.md#prisma--orm-row-factories) |
| **`src/tests/factories/`** + MSW builders; **every `src/api/endpoints/*.spec.ts`** imports factories for mocked JSON (CI [`endpoint-factory-check.sh`](../../scripts/endpoint-factory-check.sh); exempt **`http.spec.ts`**) | Inline `{ id: 1, title: "…" }` domain objects in endpoint MSW mocks | [factories.md → Client API endpoints](factories.md#client-api-endpoints-srcapiendpoints), [conventions §2](conventions.md#non-negotiables-substantive-work-and-agents) |
| One top-level **`describe`** per hook spec; outcome-focused **`it`** strings | Nested **`describe`** | [Hook checklist](conventions.md#hook-and-feature-spec-checklist) |
| **`api.*`** mocks in **`.po.tsx`** (`setupMocks()`, **`mockApiResponse`**) | **`mockApiResponse`** / **`jest.mocked(api.*)`** in **`.spec.tsx`** | [Page object pattern](conventions.md#page-object-pattern) |
| **`pnpm test:e2e`** — 0 failures; no unhandled MSW **`/api/*`** | Failing E2E or handler-noise logs | [§9](conventions.md#non-negotiables-substantive-work-and-agents), [E2E MSW](platform.md#e2e-msw-register-new-client-api-fetches) |

## TypeScript, React, CSS

| Always | Never | Details |
| ------ | ----- | ------- |
| **`export const X = (props: XProps) =>`** (arrow); **`src/…`** imports | **`export function`**, barrels under **`src/`**, **`any`**, non-null **`!`** | [conventions → TypeScript](conventions.md#typescript) |
| **`classNames()`**; **`definedProps()`** for optional spreads | **`undefined`** on optional props; template-literal **`className`** | [conventions → React](conventions.md#react--jsx) |
| Mobile-first **`(width >= …)`**; nest **`@media`** under blocks | Top-level **`@media`**, **`margin-top`** (use **`gap`**) | [conventions → CSS](conventions.md#css-and-styling) |
| **`pnpm scaffold`** for new components | Hand-rolled component folders | [components.md → Scaffolding](components.md#scaffolding) |

## Forms and API

| Always | Never | Details |
| ------ | ----- | ------- |
| RHF + **`zodResolver`** + **`useForm<z.infer<typeof schema>>`** | **`z.coerce.*`** on registered fields; resolver casts | [RHF + Zod (non-negotiable)](conventions.md#react-hook-form--zod-typing-non-negotiable) |
| Verified OAuth on private routes; **`privateRouteJson`** pattern | Guessing auth from chat memory | [api-routes.md](api-routes.md), [patterns.md](patterns.md) |

## Finish the turn

| Always | Never | Details |
| ------ | ----- | ------- |
| Handbook + **`pnpm lint:all`** + **`pnpm test:e2e`** (§9) when **`src/`** changes | Stale docs; red tree at PR | [conventions §5–9](conventions.md#non-negotiables-substantive-work-and-agents), [AGENTS.md](../../AGENTS.md) |
| **README** when user-facing setup/stack/routes change | Wrong root README | [agent-workflow.md](agent-workflow.md) |

## Context efficiency (agents)

**Automatic in Cursor:** [session-handbook-routing.sh](../../.cursor/hooks/session-handbook-routing.sh) on **sessionStart** + always-on [filtermydiscogs-handbook.mdc](../../.cursor/rules/filtermydiscogs-handbook.mdc) (**Context efficiency**)—no paste required.

Keep handbook context small:

1. **This page first**, then [llms.md](llms.md) core rows + one [llms-tasks.md](llms-tasks.md) section if needed—not whole chapters in chat.
2. **Read each routed chapter once** per task.
3. **Grep/Glob** before opening large files.
4. **Review with diffs** — **`git diff -U20 $(git merge-base HEAD <base>) -- <file>`** ([handbook-review](../../.cursor/commands/handbook-review.md)).
5. **Skills** only when **llms.md** routes there.
6. **`st view --json`** + **`git log --oneline <parent>..HEAD`** for stack scope.
7. **Stop hook** — handbook sync + **`lint:all`** + **`test:changed`** same turn as last code change ([session-stop-checks.sh](../../.cursor/hooks/session-stop-checks.sh)).

Uncertain → [decisions/README.md](decisions/README.md) or [false-choices.md](decisions/false-choices.md), then **llms.md**. Bots: [agent-workflow.md](agent-workflow.md) table only.