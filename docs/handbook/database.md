# Database

Prisma schema, crate persistence, and related API routes.

## Stack

- **ORM**: **Prisma 8 RC** — keep **`@prisma/orm-postgres`**, **`prisma`**, and **`@prisma/cli-engine`** aligned in [`package.json`](../../package.json). Current pins: **`@prisma/orm-postgres@8.0.0-rc.29`**, **`prisma@8.0.0-rc.45`** (CLI), **`@prisma/cli-engine@0.12.5`**. **`@prisma/orm-postgres` must stay in step with the CLI** — an older ORM with a newer CLI can fail **`pnpm contract:emit`** with **`CONTRACT.RELATION_INVALID`** even when [`contract.prisma`](../../src/prisma/contract.prisma) is unchanged. Do not float **`prisma`** ahead with **`^`** while the ORM pin stays on an older RC. **PSL defaults:** use **`@default(sql\`…\`)`** for database expressions (e.g. **`Users.preferences`** → **`sql\`'{}'::jsonb\``**); **`dbgenerated(...)`** was removed in recent RCs. Validate on staging/preview only until **`8.0.0` GA**; do not deploy RC builds to production.
- **Database**: PostgreSQL (Vercel Postgres in production)
- **Client**: [`src/lib/db.ts`](../../src/lib/db.ts) — contract runtime (`db`, `orm`, `countRows`, `queryRawRows`, `ormTimestamp`, `ormDate`, `sqlDate`, `sqlTimestamp`, `toOrmDate`, `toOrmJson`) backed by a shared `pg` pool. **`db`** and **`orm`** are lazy Proxies — importing the module does **not** require a database URL (public pages / Playwright e2e); the pool connects on first property access. On connect, reads **`readRuntimeDatabaseUrlFromEnv()`** and **`sanitizePostgresConnectionStringForPg()`** from [`databaseUrlEnv.ts`](../../src/lib/databaseUrlEnv.ts) (pooled Prisma Postgres host, **`DATABASE_URL_POOLED`**, **`sslmode`** normalization, **`statement_timeout`** on direct hosts only). For **`pooled.db.prisma.io`**, the pool uses shorter idle timeout, **`keepAlive`**, **`maxUses`**, and **`maxLifetimeSeconds`** (omit **`statement_timeout`** on the pool — Prisma Postgres upstream rejects it). Idle pool client errors are logged and passed to **`reportInfrastructureFailure`** (`database`, `source: pg_pool`). Transient connection failures (**`isTransientDatabaseConnectionFailure`**, including **`Connection terminated`**, connect timeouts, and pg-pool **`timeout exceeded when trying to connect`** (`connectionTimeoutMillis`)) are not captured from that listener. API routes still return **503** **`DB_CONNECTION_ERROR`**; **`reportApiRouteFailure`** skips the same transient class on **503** so a cold-start pool timeout does not open a Sentry issue. **`pool.connect`** retries once on a transient connection failure ([`pgPoolConnectRetry.ts`](../../src/lib/pgPoolConnectRetry.ts), same markers as **`isTransientDatabaseConnectionFailure`**) so a cold instance can open a new socket before the route returns **503**.

**Contract** (source of truth): [`src/prisma/contract.prisma`](../../src/prisma/contract.prisma). Emitted artifacts: [`src/prisma/contract.json`](../../src/prisma/contract.json), [`src/prisma/contract.d.ts`](../../src/prisma/contract.d.ts). CLI config: [`prisma.config.ts`](../../prisma.config.ts). After **`pnpm contract:emit`** on the rc.10+ toolchain, **`contract.d.ts`** exports a **`Models`** namespace (and related **`RelationKeys`** wiring) for typed row shapes — regenerate and commit both emitted files when upgrading Prisma; do not edit them by hand.

Domain models use **PascalCase** plural names (`Users`, `Crates`, `CrateReleases`, …) with **camelCase** fields in queries (`userId`, `discogsUserId`, `releaseData`). API responses still expose **snake_case** via [`src/lib/db-mappers.ts`](../../src/lib/db-mappers.ts) (crate + layout slices; [`db-mappers.spec.ts`](../../src/lib/db-mappers.spec.ts) — Date and ISO **`updatedAt`**, null **`foundAt`** / omitted **`sectionId`**, omitted marker **`parentId`** / **`accentKey`**) and [`src/lib/crate-release-mapper.ts`](../../src/lib/crate-release-mapper.ts) (full release/marker rows; [`crate-release-mapper.spec.ts`](../../src/lib/crate-release-mapper.spec.ts)).

## Prisma 8 workflow

| Step | Command |
|------|---------|
| Emit contract types | `pnpm contract:emit` |
| Re-infer contract from live DB | `pnpm contract:infer` |
| Apply contract to DB | `pnpm db:push` (`prisma db update`) |
| Deploy pending graph migrations (preview/local only) | `pnpm db:migrate:deploy` |
| Sign DB (preview/local reconcile path only) | `pnpm db:sign` |
| Verify marker + schema | `pnpm db:verify` |
| Validate migration files (no DB) | `pnpm migration:check` |
| Plan next migration | `pnpm migration:plan` |

`postinstall` runs **`contract:emit`** only (no **`DATABASE_URL`** required — [`prisma.config.ts`](../../prisma.config.ts) omits `db.connection` when unset). **`pnpm build`** on Vercel runs **`contract:emit`**, **[`scripts/migrate-deploy.sh`](../../scripts/migrate-deploy.sh)** (**`prisma migration check`**, then **`prisma db migrate --yes --to production|preview --permit-policy-change`** when **`VERCEL_ENV`** / CI is set, then **`prisma db sign <ref> --no-advance-ref`** with **`--force`** on production so capability / **`profileHash`** upgrades re-sign migrate-only databases), **[`scripts/db-verify-build.sh`](../../scripts/db-verify-build.sh)** (**`prisma db verify`** — fails the build on **`CONTRACT.SIGNATURE_MISMATCH`**), then **`next build`**. **Production Postgres never uses `prisma db update` (reconcile).** Refs **[`migrations/app/refs/production.json`](../../migrations/app/refs/production.json)** (`change: ["migrate"]`) and **`preview.json`** (`migrate` + `reconcile`) declare Prisma 8 change policy; the production build applies the production ref so **`db update`** is refused after the first successful production deploy (**deploy-time **`db sign --force`** is intentional**; ad-hoc laptop **`pnpm db:sign`** against production stays blocked).

Mutating **`db:*`** scripts against **`.env.local`** go through **[`scripts/run-prisma-with-local-env.sh`](../../scripts/run-prisma-with-local-env.sh)** and **[`scripts/guard-local-database-mutation.sh`](../../scripts/guard-local-database-mutation.sh)** — blocked when **`pnpm db:pull:prod`** stamped **`FMD_DATABASE_TARGET=production`**. DDL on production runs **only** inside **`pnpm build`** on Vercel (same release as the app). **`pnpm db:verify-env-alignment`** checks the file **and** warns when **`DATABASE_URL`** / **`POSTGRES_URL`** / **`DATABASE_URL_POOLED`** already in the environment disagree with that file.

### Production / preview database (releases)

**Not every release needs manual DDL.** Ship contract + migration files in git; **Vercel `pnpm build` applies pending migrations and verifies** before **`next build`**. That keeps schema and app on the same deployment (avoid running reconcile/`db update` on production from a laptop — it changes Postgres immediately while old app code may still be live).

Before a **`v*`** tag, **`scripts/release-local.sh`** runs **`pnpm db:release-preflight:production`** (read-only: env alignment, **`migration check`**, **`db migrate --dry-run --to production --permit-policy-change`** on pulled production env — same **`--permit-policy-change`** as **`migrate-deploy.sh`**). It does **not** run **`db verify`** (deploy **`db-verify-build.sh`** does, after migrate). Use **`pnpm db:release-preflight:preview`** for preview/staging. Investigate when preflight **`db migrate --dry-run`** or build logs show **`SIGNATURE_NOT_IN_GRAPH`**, destructive pending migrations, or **`CONTRACT_SIGNATURE_*`** warnings — fix with **`migration plan`** + commit, not production **`db update`**.

Runtime uses **`DATABASE_URL_POOLED`** when its DB identity (user + database path) matches **`POSTGRES_URL`** / **`DATABASE_URL`**; otherwise [`readRuntimeDatabaseUrlFromEnv`](../../src/lib/databaseUrlEnv.ts) derives the pooled host from the integration URL so a stale pooled secret cannot route traffic to a different Postgres. Still run **`pnpm db:apply-vercel-database-env`** when secrets drift; misaligned **`DATABASE_URL_POOLED`** previously caused **`CONTRACT_SIGNATURE_*`** warnings after signing on the real database.

**When `src/prisma/contract.prisma` or migrations ship:**

| Target | Local / preflight | Applies DDL |
|--------|-------------------|-------------|
| **Preview** (staging branch → Vercel Preview) | `pnpm db:pull:staging` → alignment → **`pnpm migration:status`** / **`db:release-preflight:preview`**. Optional: **`pnpm db:push`** or **`pnpm db:migrate:deploy`** against preview when iterating. | **Vercel Preview `pnpm build`** (`--to preview`) |
| **Production** (tag → **`main`** → Vercel Production) | **`pnpm db:release-preflight:production`** before tag only. **`pnpm db:pull:prod`** is for read-only verify/status — **no** local **`db:push`**, **`db sign`**, or **`db migrate`**. | **Vercel Production `pnpm build`** (`--to production`) |

After **`migration plan`** commits a new package, point refs at the new head: **`pnpm exec prisma migration ref set production <migration-dir>`** and the same for **`preview`** (or update both ref **`hash`** fields to the destination contract). **`make release`** ([platform.md → Releases](platform.md#releases)) runs production preflight and tags; it does **not** migrate — production DDL is always the production deploy build.

### Production database release runbook

**Agents:** load **[`.cursor/skills/production-database-release/SKILL.md`](../../.cursor/skills/production-database-release/SKILL.md)** and follow it end-to-end when the user mentions production DB release, preflight, contract migrations, `db:pull:prod`, or avoiding manual prod DDL. Humans can use this section or ask the agent to run **`/production-database-release`**.

This matches **Prisma 8** guidance: production changes **only** through committed **`migration plan`** + **`db migrate`** in the deploy pipeline — never **`prisma db update` (reconcile)** on production. Preview/local may still **`db update`** (`pnpm db:push`) when the preview ref allows **`reconcile`**.

#### Principles

| Rule | Why |
|------|-----|
| **Production DDL only in Vercel `pnpm build`** | Schema and app ship on the same deployment; manual prod DDL ahead of deploy breaks live traffic (missing columns → API 500s). |
| **`migration plan` + git + `db migrate` on deploy** | Reviewable, replayable history; Prisma migrate-only policy on prod refuses reconcile. |
| **Preflight is read-only on production** | `db:release-preflight:production` checks migration graph/plan via **`db migrate --dry-run`**; it does not apply DDL or run **`db verify`**. |
| **Never reset prod** | Recover with new migrations or off-graph procedures in Prisma docs — not `db update` on migrate-only databases. |

#### Policy refs (repo)

| Ref file | `change` policy | Used by |
|----------|----------------|---------|
| [`migrations/app/refs/production.json`](../../migrations/app/refs/production.json) | **`migrate` only** | Vercel **Production** build (`migrate-deploy.sh` → `--to production --permit-policy-change`) |
| [`migrations/app/refs/preview.json`](../../migrations/app/refs/preview.json) | **`migrate` + `reconcile`** | Vercel **Preview** build; local **`db:push`** after `db:pull:staging` |

After the first successful production deploy with this wiring, Postgres records migrate-only policy; **`prisma db update`** and **`db sign`** against production fail with **`MIGRATION.CHANGE_POLICY_FORBIDS`** even if someone bypasses the local guard.

#### Local guard (laptop)

| Mechanism | Behavior |
|-----------|----------|
| **`pnpm db:pull:prod`** | Stamps **`FMD_DATABASE_TARGET=production`** in **`.env.local`** via [`stamp-fmd-database-target.sh`](../../scripts/stamp-fmd-database-target.sh). |
| **`run-prisma-with-local-env.sh`** | All mutating **`db:*`** scripts route through here. |
| **`guard-local-database-mutation.sh`** | Blocks **`db push`**, **`db sign`**, **`db migrate:*`** when target is production (unless **`FMD_PRISMA_DEPLOY_PIPELINE=1`** in CI/Vercel build). |

**Removed:** one-off **`db:reconcile-production-vote-removal`** and **`db:migrate:prod`** — do not reintroduce.

#### Flow (contract or migration release)

```mermaid
flowchart TD
  A[Edit contract.prisma] --> B[pnpm contract:emit]
  B --> C[pnpm migration:plan on preview DB]
  C --> D[Commit migrations/ + snapshots + refs]
  D --> E[Merge to staging — Preview build applies migrate --to preview]
  E --> F[pnpm db:release-preflight:production]
  F --> G{Green?}
  G -->|no| H[Fix graph or migrations — never prod db update]
  G -->|yes| I[pnpm release / tag v*]
  I --> J[main Production build: migrate --to production + verify + next build]
```

#### Authoring a new migration (preview)

1. **`pnpm db:pull:staging`** (preview DB; **`FMD_DATABASE_TARGET=preview`**).
2. **`pnpm db:verify-env-alignment`** (or sync pooled URL — see Alignment below).
3. Edit [`src/prisma/contract.prisma`](../../src/prisma/contract.prisma) → **`pnpm contract:emit`**.
4. **`pnpm migration:plan`** — answer data-loss flags (`--delete` / `--rename` / `--convert` as prompted). Edit **`migration.ts`** placeholders if needed; self-emit with `node migrations/app/<dir>/migration.ts`.
5. **`pnpm migration:check`** (no DB).
6. **`pnpm exec prisma migration ref set preview <migration-dir>`** and **`… ref set production <migration-dir>`** (or update both ref **`hash`** fields to the destination contract).
7. Apply on preview: merge to **`staging`** and let Preview **`pnpm build`** run, *or* locally **`pnpm db:migrate:deploy`** / **`pnpm db:push`** when iterating.
8. **`pnpm test:changed`** / **`pnpm lint:all`**; PR stack per [platform.md → Stacked PRs](platform.md#stacked-pull-requests-st).

#### Shipping to production (human or agent)

1. Confirm Preview deploy green after merge.
2. From **`staging`**: **`pnpm db:release-preflight:production`** (or **`pnpm release`**, which runs it before tagging).
3. If preflight fails on **`db migrate --dry-run`** (**`SIGNATURE_NOT_IN_GRAPH`**, **`MIGRATION.POLICY_MISMATCH`** without **`--permit-policy-change`**, destructive pending steps): fix with **new committed migrations** — **do not** run **`prisma db update`** on production. After tag, the Production build must show **`db-verify-build: OK`** after migrate.
4. **`pnpm release`** (or **`release-tag`** workflow) — tag only; **no** local prod migrate.
5. Watch Vercel Production build: **`migrate-deploy.sh`** → **`db migrate --to production`** → **`db-verify-build.sh`** → **`next build`**.
6. Smoke critical routes; watch Sentry for SQL / contract errors.

#### Allowed vs forbidden (production)

| Allowed locally (after `db:pull:prod`) | Forbidden on production |
|--------------------------------------|-------------------------|
| **`pnpm db:verify`** | **`pnpm db:push`** (`db update`) |
| **`pnpm exec dotenv-cli -o -e .env.local -- prisma migration status --to production`** | **`pnpm db:sign`** |
| **`pnpm db:release-preflight:production`** | **`pnpm db:migrate:deploy`** with prod-stamped `.env.local` |
| Read-only **`prisma db migrate --dry-run --to production --permit-policy-change`** (preflight file) | Any custom script wrapping **`prisma db update --delete …`** |

#### Scripts and package commands

| Command | Role |
|---------|------|
| **`pnpm migration:check`** | No DB — validate migration files before PR/release. |
| **`pnpm db:release-preflight:preview`** | Read-only preview gate. |
| **`pnpm db:release-preflight:production`** | Read-only production gate before tag (**`migration check`** + **`db migrate --dry-run`**; no **`db verify`**). |
| **`pnpm release`** | Vercel team verify + production preflight + tag push ([`release-local.sh`](../../scripts/release-local.sh)). |
| **`scripts/migrate-deploy.sh`** | **`migration check`** + **`db migrate --to production|preview`** during **`pnpm build`**. |
| **`scripts/db-verify-build.sh`** | **`db verify`** during **`pnpm build`**. |

#### Incidents and diagnostics

| Symptom | Likely cause | Response |
|---------|--------------|----------|
| **`column … does not exist`** right after manual prod DDL | DB ahead of deployed app | **Deploy** matching app from **`staging`**/`main`; do not run more DDL. |
| **`CONTRACT.SIGNATURE_MISMATCH`** (“signed for other capabilities”) on build | **`profileHash`** moved (Prisma upgrade / capability list) while **`storageHash`** unchanged | Ensure deploy runs **`db migrate`** then **`db sign`** ([`migrate-deploy.sh`](../../scripts/migrate-deploy.sh)); commit **`contract emit`** snapshot **`profileHash`** updates. No schema migration — do not **`migration plan`** a noop self-edge. |
| **`CONTRACT.SIGNATURE_MISMATCH`** (storage / other) on build | Pending migration not applied | Fix graph; ensure Production build runs **`db migrate`** (check build logs). |
| **`SIGNATURE_NOT_IN_GRAPH`** | DB signature not on migration path | **`migration plan`** from signature to target — [Prisma P8 migrations reference](https://www.prisma.io/docs/orm/migrations/applying-a-migration); never prod **`db update`**. |
| **`MIGRATION.CHANGE_POLICY_FORBIDS`** on `db update` | Migrate-only policy (expected) | Use **`db migrate`** via deploy only. |
| **`MIGRATION.POLICY_MISMATCH`** on preflight **`--dry-run`** | Preview without **`--permit-policy-change`** while DB has no migrate-only policy yet | Preflight and **`migrate-deploy.sh`** both pass **`--permit-policy-change`**; first production deploy records policy. |

Official Prisma CLI: [db migrate](https://www.prisma.io/docs/cli/db-migrate), [db update](https://www.prisma.io/docs/cli/db-update) (preview/local reconcile only), [Applying a migration](https://www.prisma.io/docs/orm/migrations/applying-a-migration).

**Alignment** (when pulling env for preflight or preview work):

```bash
pnpm db:verify-env-alignment    # file + shell: POSTGRES_URL vs DATABASE_URL_POOLED; stale mise exports
# or fix in file:
node --experimental-strip-types scripts/sync-pooled-database-url-from-postgres.ts .env.local
# on Vercel (integration source of truth):
pnpm db:apply-vercel-database-env production   # or preview
```

After **updating Vercel env** without a git deploy, trigger a **new Production deployment** so functions read the new **`DATABASE_URL_POOLED`**.

Legacy timestamp SQL under [`prisma/migrations/`](../../prisma/migrations/) remains applied on existing databases; new schema changes use the P8 graph migration CLI.

**Repo graph (`migrations/`):** Commit the full tree — [`migrations/app/`](../../migrations/app/) (baseline **`migration.ts`**, **`ops.json`**, refs under **`migrations/app/refs/`**) and [`migrations/snapshots/<storageHash>/`](../../migrations/snapshots/) (**`contract.json`** + **`contract.d.ts`** at the signed hash). First baseline PRs are often **thousands of lines** (generated contract types dominate); that is expected — **do not** `.gitignore` snapshots or strip them to shrink the diff. [`.gitattributes`](../../.gitattributes) marks snapshot contract files **`linguist-generated`**. Tooling: Biome **`!!migrations`** ([`biome.json`](../../biome.json)), Knip **`ignoreFiles`** for **`migrations/app/**/migration.ts`** ([`knip.json`](../../knip.json)). Jest **`collectCoverageFrom`** and Codecov only track **`src/**`** — no extra coverage ignore for **`migrations/`**.

Query pattern (fluent chaining): `orm.Crates.where((crate) => crate.userId.eq(userId)).orderBy(...).all()`. Single-row writes after **`where`**: **`updateFirst`** / **`deleteFirst`** (not **`update`** / **`delete`** — renamed in **`8.0.0-rc.29`**); bulk **`updateAll`**, **`deleteAll`**, and **`updateAndCount`** keys are unchanged. **`upsert`**: pass **`conflictOn`** as a **field-name array** for one unique target (e.g. **`conflictOn: ["discogsUserId"]`** or **`["userId", "trackKey"]`**) — conflict values come from **`create`**, not object literals (**`8.0.0-rc.30`**). Per-crate release totals for list UIs: [`fetchCrateReleaseCountsByCrateId`](../../src/lib/crate-release-counts.server.ts) (`CrateReleases` **`groupBy("crateId")`** + **`aggregate.count()`**). Pagination: **`.offset(n).limit(m)`** (not `.skip`/`.take`). Row counts: `countRows(orm.Users.where(...))`. Transactions: `db.transaction(async (tx) => tx.orm.public.…)`.

The contract uses **string temporal types** — **`TimestampString(3)`**, **`DateString`**, **`TimestamptzString`** in [`contract.prisma`](../../src/prisma/contract.prisma) — so ORM reads/writes ISO strings without a Temporal polyfill. Timestamp filters and writes: **`ormTimestamp(date)`** → `TimestampString<3>`. Date filters and writes: **`ormDate(date)`** → `YYYY-MM-DD`. Raw SQL: **`queryRawRows(db.raw.sql\`…\`.returnsRow({…}).build())`** with **`sqlDate()`** / **`sqlTimestamp()`** for parameter interpolation; **`returnsRow`** codec ids use the current registry (e.g. **`pg/timestamp-string@1`**, **`pg/date-string@1`** — not retired `pg/timestamp@1`). When reading ORM date/timestamp strings into JS date math, use **`toOrmDate()`**. For **jsonb** writes, domain types (e.g. `UserPreferences`, `DiscogsRelease`) are not assignable to ORM **`JsonValue`** — use **`toOrmJson(value)`** at the write boundary instead of casting the whole `create`/`upsert` argument.

See [`prisma-next.md`](../../prisma-next.md) for more examples.

**Runtime errors:** [`prismaKnownRequestError.server.ts`](../../src/lib/prismaKnownRequestError.server.ts) duck-types known request failures by **`name`**, **`code`**, and **`message`** — do **not** import **`@prisma/client`**. Tests construct errors with [`PrismaClientKnownRequestError`](../../src/tests/helpers/prismaKnownRequestError.ts).

**Jest + ESM ORM:** [`jest.config.ts`](../../jest.config.ts) maps **`@prisma/orm-postgres/orm-client`**, **`@prisma/orm-postgres/runtime`**, and **`@prisma/orm-postgres/static`** ( **`contractFromJson`** in [`db.ts`](../../src/lib/db.ts) ) to [`.jest/__mocks__/`](../../.jest/__mocks__/) so specs can **`jest.mock("src/lib/db")`** via [`createDbModuleMock`](../../src/tests/mocks/mockDb.ts) without loading real ESM ORM bundles under Jest CJS. **`createDbModuleMock`** exposes **`orm`** as a **plain object** with enumerable model keys (e.g. **`CrateSetMarkers`**), so **`"CrateSetMarkers" in orm`** is **true** in Jest but **false** on the real Prisma **`orm.public`** get-only Proxy even when **`orm.CrateSetMarkers.where`** exists — feature detection must use delegate access (see **`hasCrateSetMarkerDelegate`** in [`crate-layout-query.server.ts`](../../src/lib/crate-layout-query.server.ts): **`typeof orm.CrateSetMarkers?.where === "function"`**), and [`crate-layout-query.server.spec.ts`](../../src/lib/crate-layout-query.server.spec.ts) documents the proxy shape. Route specs that import [`api-helpers.ts`](../../src/lib/api-helpers.ts) (which pulls public-crate metadata) may still need **`jest.mock("src/lib/public-crate.server")`** or the **`api-helpers`** manual mock — see [conventions.md → Testing](conventions.md#testing).

**Contract scope:** [`contract.prisma`](../../src/prisma/contract.prisma) is the P8 source of truth; extend it (then **`pnpm contract:emit`**) when production code needs tables or columns that still exist only on the legacy [`prisma/schema.prisma`](../../prisma/schema.prisma) snapshot until the migration layer is complete.

## Models

### `User`

| Field | Notes |
|-------|-------|
| `discogs_user_id` | Primary key — Discogs user ID from **verified OAuth identity** |
| `username` | Discogs username (updated on login) |
| `preferences` | JSON blob for account settings (see below) |
| `login_count` | Completed OAuth logins (incremented in [`recordDiscogsLogin`](../../src/lib/user.server.ts)) |
| `support_toast_dismissed` | When `true`, the support-project action toast is never shown again |
| `support_toast_pending` | Set when `login_count` reaches the support threshold (if not dismissed), on **first successful Collection Ask**, **first playlist create**, **first saved filter view** ([`PATCH /api/user/preferences`](../../src/app/api/user/preferences/route.ts)), or **first public crate/playlist share** ([`PUT /api/crates/[id]`](../../src/app/api/crates/[id]/route.ts) / [`PATCH /api/playlists/[id]`](../../src/app/api/playlists/[id]/route.ts) when `private` becomes `false`). Engagement flags live under `preferences._engagement` (`collectionAskUsed`, `firstPlaylistDone`, `firstSavedViewDone`, `firstPublicShareDone`) ([`support-project-toast.server.ts`](../../src/lib/support-project-toast.server.ts)). Eligibility on **`GET /api/auth/check`** is `support_toast_pending` **or** `login_count > 1` (and not dismissed). Event APIs may return `showSupportProjectToast` for immediate client toasts ([`applySupportProjectToastFromApi`](../../src/utils/supportProjectToastFromApi.ts)) |
| `last_seen_at` | Last authenticated activity timestamp; set on every login and throttled updates from **`GET /api/auth/check`** via [`touchUserLastSeenBestEffort`](../../src/lib/user.server.ts) (wraps [`touchUserLastSeen`](../../src/lib/user.server.ts), 15-minute interval; fire-and-forget, failures logged only) |
| `created_at` / `updated_at` | Row timestamps |

One row per Discogs account. **`Crate.user_id`** references **`User.discogs_user_id`** with **`ON DELETE CASCADE`**. Rows are created/updated on OAuth login via [`recordDiscogsLogin`](../../src/lib/user.server.ts) in the auth callback and token-reuse paths.

**`preferences`** (versioned JSON, typed as [`UserPreferencesJson`](../../src/types/userPreferences.types.ts), parsed by [`user-preferences.server.ts`](../../src/lib/user-preferences.server.ts)):

| Field | Default | Purpose |
|-------|---------|---------|
| `persistFilters` | `true` | When `false`, filter/sort selections are not restored on the next visit |
| `autoPlayOnQueueAdd` | `true` | When `true`, the first track added to an empty queue starts playback immediately and opens the video panel |
| `extendQueueWithSimilarReleases` | `false` | When `true`, playback appends one related collection track at a time when up next runs low |
| `theme` | `"system"` | App color theme (`amber`, `codex`, `dark`, `dim`, `discogs`, `forest`, `futuristic`, `high-contrast`, `light`, `midnight`, `sepia`, `slate`, `wine`, or `system`) |
| `view` | `{ currentView: "card", previousView: "card" }` | Default releases view (`card`, `list`, or `random`) |
| `filters` | Default empty filter state | Saved filter selections when `persistFilters` is `true` (styles, years, formats, sort, style/format/year match mode, search query) |
| `filterViews` | `[]` | Named saved filter snapshots (search, facets, sort) synced across browsers; up to 20 entries |
| `analyticsConsent` | unset | Optional boolean mirror of the analytics cookie choice when set from Settings |

Client reads/writes via **`GET`** / **`PATCH`** [`/api/user/preferences`](../../src/app/api/user/preferences/route.ts). **`GET`** is read-only: it loads the authenticated **`User`** row with **`.first()`** and returns defaults when missing (user rows are created on OAuth login or the first **`PATCH`**). [`useUserPreferencesSync`](../../src/hooks/useUserPreferencesSync.hook.ts) (mounted from [`Providers.tsx`](../../src/components/Providers.tsx)) resets **`theme`** to **`system`** while logged out (guest default). On first login it **seeds local → server only when the server field is still at its default** (e.g. filters saved on preview/staging hydrate into a fresh local browser instead of being overwritten by empty **`localStorage`**); local **`system`** theme is **not** seeded (guest placeholder only). Otherwise it applies server prefs via **`setTheme`**, **`viewStateAtom`**, and **`persistedFiltersAtom`**. Authenticated **`PATCH`** calls go through [`usePersistUserPreferences`](../../src/hooks/usePersistUserPreferences.hook.ts) and [`userPreferencesPersistQueue.ts`](../../src/utils/userPreferencesPersistQueue.ts) (debounced filter writes, merged patches)—from [`ThemeSwitcher`](../../src/ui/ThemeSwitcher/ThemeSwitcher.component.tsx), [`useViewDispatch`](../../src/hooks/useViewAtoms.hook.ts), [`useFiltersDispatch`](../../src/hooks/useFilterAtoms.hook.ts), [`SettingsClient`](../../src/components/Settings/SettingsClient.component.tsx), and the sync hook’s first-login seed. **`PATCH`** upserts preferences in one Prisma round trip.

### `Crate`

| Field | Notes |
|-------|-------|
| `user_id` | Discogs user ID from **verified OAuth identity** (matches Prisma `Int`; not the cookie alone) |
| `id` | UUID string |
| `name` | Display name |
| `username` | Discogs username (for public crate attribution) |
| `is_default` | One default crate per user |
| `private` | When `false`, crate is publicly viewable at `/crate/[id]` |
| `packed_enabled` | When `true`, owner sees gig-packing checklist UI on the crate detail page ([`/crates/[id]`](../../src/app/crates/[id]/page.tsx); default **`false`**) |
| `notes` | Optional free-text notes for the crate; editable in **Edit crate** and the owner detail page set-notes scratchpad (not exposed on public crate routes) |

Composite primary key: **`[user_id, id]`**.

### `CrateRelease`

Stores a release snapshot as **`release_data` JSON** keyed by Discogs **`instance_id`**. Optional **`found_at`** timestamp marks albums **packed for a gig** (owner-only; not exposed on public crate routes). **`sort_order`** controls display order within a crate (ascending; spaced by 1000; backfilled from **`added_at DESC`** on migration).

Composite primary key: **`[user_id, crate_id, instance_id]`**. Cascades on crate delete.

### `CrateSetMarker`

Owner-only section labels within a crate layout (e.g. “Peak hour”, nested “Deep House” under “Early Set”). Composite primary key: **`[user_id, crate_id, id]`** (UUID). **`sort_order`** interleaves with releases in the unified layout. Optional **`parent_id`** (self-FK, max depth 2) for nested groups; optional **`accent_key`** (curated palette → `--crate-section-accent-*` in [`base.css`](../../src/styles/themes/base.css)). Not returned on public crate routes.

**`CrateRelease.section_id`** (nullable FK → marker) stores explicit group membership for layout saves. On the owner crate page, only releases with **`section_id`** set count as section members (styled inside the group); other rows in the same structural block keep a neutral background. Dragging directly under a section header (or below another member) assigns membership; inserting **above** the first unsectioned release below a member run does **not** join the group. Dragging out clears it. On save, stale **`section_id`** values are cleared when the marker is missing, the release sits above its marker, or an unsectioned row appears between earlier members and the release (legacy “everything below the marker” data). **`CrateLayoutList`** wraps each marker’s structural block in a **`sectionGroup`** element (header [`CrateSetMarkerRow`](../../src/components/Crates/CrateSetMarkerRow.component.tsx) plus **`.sectionBody`**). When a group has no member releases, the body sets **`data-section-empty`** and reuses the **Add section** insert row (**`section-empty:{markerId}`** droppable id via **`getCrateLayoutSectionEmptyDropId`**) so clicking **+** or dropping a release both target the slot under the header; the portaled line indicator stays off over that zone (only above/below sortable rows elsewhere). When the body has members, a dashed **Drop release here** footer (**`section-end:{markerId}`** via **`getCrateLayoutSectionMemberEndDropId`**) mounts an **absolute** bottom hit target while dragging a release or section marker (dashed accent **`color-mix`** chrome only on **`isOver`**) and inserts after the last member (before unsectioned rows in the same structural block). Nested subsections that are the last body segment set **`suppressMemberEndDrop`** so only the parent footer shows; **`shouldShowCrateLayoutInsertZoneAtSectionBodyTail`** adds an **Add section** row below the nested card when needed. Nested **`.sectionGroupNested`** cards inside **`.sectionBody`** use inset **`border-radius`**, border, background, and **`overflow: hidden`**. **`moveCrateLayoutSectionBeforeSortableId`** accepts **`section-end:*`** when moving a descendant subgroup onto the parent footer. No duplicate insert row renders below an empty group. When **`accent_key`** is set, the group **`li`** also gets **`data-section-accent`** and defines **`--crate-section-inner-border*`** tokens so inner chrome (header rule, row dividers, notes inputs, marker label/add-group controls, section and member drag handles, empty drop, outer border) **`color-mix`**es the palette accent instead of plain **`--border`**. **Horizontal row chrome:** **`sectionGroup`** **`margin-inline`** matches top-level **`layoutReleaseRow`** insets so grouped and loose releases share drag-handle and action-column alignment; member rows use the same **`CrateReleaseList`** **`.row`** padding as ungrouped rows (no extra section-only horizontal padding). **`--crate-layout-drag-handle-width`** on **`CrateLayoutList`** / **`CrateReleaseList`** **`.row`** keeps the mobile notes disclosure indent aligned with the grip column. **`--crate-layout-row-padding-inline`** ( **`--space-4`**, **`--space-5`** at **`>=1024px`**) on **`CrateLayoutList`** sets shared row **`padding-inline`** for release rows, packed rows, and full-width section marker heads so action buttons share the same inset inside **`sectionGroup`** borders and on loose rows. Section-head corner radius in [`CrateLayoutList.module.css`](../../src/components/Crates/CrateLayoutList.module.css) keys off **`data-section-empty`** (**`.sectionGroup:has(> .sectionBody[data-section-empty])`**) rather than marker-only **`:has()`** in [`CrateSetMarkerRow.module.css`](../../src/components/Crates/CrateSetMarkerRow.module.css). When more layout rows follow a group, **`buildCrateLayoutRenderSegments`** sets **`showInsertAfter`** / **`insertAfterIndex`** on section segments so the **Add section** split control renders **below** the group border (including before unsectioned releases that still sit in the structural block). In-section member rows only show inline splits before another member or nested subsection, not before rows rendered outside the chrome. Existing markers backfill with **`parent_id` null**; the section-tree migration backfilled **`section_id`** once from layout order.

**Layout lib (owner DnD):** [`crate-layout.ts`](../../src/lib/crate-layout.ts) builds the merged release/marker list, filters **visible** rows when **hide packed** is on (`getVisibleCrateLayoutItems`, `countVisibleCrateReleases`), merges a **visible-only reorder** back into the full list without moving hidden packed rows (`mergeReorderedVisibleCrateLayout`), normalizes sort orders for PUT payloads, and reorders with **`reorderCrateLayoutItems`** (release-over-release uses **`resolveCrateLayoutReleaseOverReleaseInsertBefore`** so multi-row jumps and section-exit drops are not off-by-one when the **`<li>`** is taller than the identity row; pointer **Y** vs the upper **`CRATE_LAYOUT_POINTER_INSERT_BEFORE_BAND`** (40%) of **`over.rect`** as input). **`resolveCrateLayoutDropIndicatorForDrag`** reuses the same **`resolveCrateLayoutReleaseOverReleaseInsertBefore`** outcome for release-over-release so the portaled line matches the committed slot. List-level **Add section** slots expose release droppable ids **`layout-insert:{visibleIndex}`** via **`getCrateLayoutListInsertDropId`** / **`getCrateLayoutListInsertIndexFromDropId`**; **`reorderCrateLayoutReleaseToVisibleInsertIndex`** moves the dragged release to that visible index. On **`CrateDetailClient`**, toolbar **+** mounts are portaled outside the **`<ul>`**; **`layout-insert:0`** registers on the top mount only while dragging a release that is not already first (portaled line shows the insert edge—no dashed head zone in the list). The bottom **`layout-insert:{n}`** droppable still renders as a zero-height tail overlay ([`CrateLayoutListHeadInsert.module.css`](../../src/components/Crates/CrateLayoutListHeadInsert.module.css)) with a dashed hit target when dragging a non-last release. **`CrateLayoutList`** uses **`MeasuringStrategy.Always`**, **`over ?? collisions[0]`** on **`onDragOver`**, and a portaled **`.layoutDropIndicator`**; sibling rows keep **`transform: none`** during drag. **`topInsertMount`** / **`bottomInsertMount`** portal toolbar chrome outside the **`<ul>`**. [`crate-section-layout.ts`](../../src/lib/crate-section-layout.ts) renders section segments, drop indicators, and section-id resolution; **`buildCrateLayoutRenderSegments`** and **`shouldShowCrateLayoutInsertZoneAfterLooseInLayout`** place **Add section** splits (see **`showInsertAfter`** / **`insertAfterIndex`** on section segments above). It treats **`section-empty:*`** ids like marker ids when reordering visible items; **`section-end:*`** drops append after the section member run via **`reorderCrateLayoutReleaseOverSectionMemberEnd`**. **`resolveCrateLayoutDropIndicatorForDrag`** returns **`null`** over **`section-empty:*`** and **`section-end:*`** (those targets use inline dashed zones), draws on **`layout-insert:*`**, and elsewhere **`CrateLayoutList`** shows a portaled **primary** line (2px) aligned to the insert edge from **`resolveCrateLayoutDropIndicator`**. **`getCrateLayoutSectionBlock`** for nested markers (**`parent_id` set**) ends before sibling member releases in the parent body ( **`section_id`** not equal to the subsection and not a descendant marker id), so subgroup drags do not swallow parent-level members; **`moveCrateLayoutSectionBeforeSortableId`** re-infers **`parent_id`** on moved markers and accepts parent-member release targets when the active marker belongs to that parent block. **`filterCrateLayoutMarkerDragCollisions`** still blocks cross-group member targets for unrelated section drags. **`applyResolvedCrateLayoutSectionIds`** sets **`forcedSectionId`** on the moved release when the drop target is **`section-empty:*`** or **`section-end:*`** (position-only inference cannot distinguish that slot from inserting above the first unsectioned row below members); otherwise it **`inferCrateLayoutSectionIdForReleaseIndex`** for the moved row. **`applyCrateLayoutListDragReorder`** is the drag-end orchestrator (release reorders merge visible changes back into the full list; **section-marker** drags move the section block on the **full** layout so hidden packed rows stay with their group). It then runs **`applyResolvedCrateLayoutSectionIds`**. **`CrateLayoutList`** calls that helper on **`onDragEnd`**, updates local state, then debounces **`updateCrateLayout`** (~300ms) through **`CrateProvider`**. Owner **Delete section** opens **`ConfirmDialog`** for every marker (including unsaved **`temp-marker-*`** rows), then runs **`reparentCrateLayoutMarkersAfterDelete`**, then the same PUT path (**`crateLayoutItemsToPutRequest`** → **`PUT /api/crates/[id]/layout`**). Server parsing lives in [`crate-layout.server.ts`](../../src/lib/crate-layout.server.ts): **`buildCrateLayoutUpdate`** validates the payload and resolves **`section_id`**; **`applyCrateLayoutUpdate`** batches **`sort_order`** / **`section_id`** for every release in one SQL **`UPDATE … FROM unnest(…)`** (avoids per-row N+1 on large crates), upserts kept markers, and runs **`crateSetMarker.deleteMany`** for ids not in **`markerIdsToKeep`** (an empty keep list deletes every marker row for that crate). Deleting the last section group must accept a releases-only payload with **`markersToUpsert: []`** and **`markerIdsToKeep: []`**, clearing release **`section_id`** via **`resolveCrateLayoutSectionIds`**. **Layout reads (owner GET + layout PUT prefetch):** [`crate-layout-query.server.ts`](../../src/lib/crate-layout-query.server.ts) — **`findCrateReleasesForLayout`**, **`findCrateSetMarkersForLayout`** (legacy schema fallback when **`sort_order`** / **`crate_set_markers`** is missing), and **`hasCrateSetMarkerDelegate`** (gates **`PUT /api/crates/[id]/layout`** when markers cannot be persisted — must not use **`in orm`**; see **Jest + ESM ORM** above). Regression coverage: [`crate-layout.spec.ts`](../../src/lib/crate-layout.spec.ts), [`crate-section-layout.spec.ts`](../../src/lib/crate-section-layout.spec.ts) (including empty-section drops), [`crate-layout.edge-cases.spec.ts`](../../src/lib/crate-layout.edge-cases.spec.ts) (single flat **`describe("crateLayoutEdgeCases")`**, including **`layout-insert:0`** with no groups), [`crate-layout.server.spec.ts`](../../src/lib/crate-layout.server.spec.ts) (**`buildCrateLayoutUpdate`**, including group-delete save), [`crate-layout-query.server.spec.ts`](../../src/lib/crate-layout-query.server.spec.ts) (**`hasCrateSetMarkerDelegate`**), and pointer DnD wiring in [`CrateLayoutList.spec.tsx`](../../src/components/Crates/CrateLayoutList.spec.tsx) (row reorder, edge-mount top insert drop, section-delete confirm).

### `UserTrack`

Per-user playback stats for collection tracks (same identity as the playback queue: **`track_key`** = `` `${instance_id}:${track_position}` ``). Contract model **`UserTracks`**; server persistence via **`orm.UserTracks`** in [`user-track.server.ts`](../../src/lib/user-track.server.ts) (read-modify-write for counter increments — no legacy **`prisma.userTrack`** client). User-owned data (not product analytics); rows cascade when **`Users`** is deleted.

| Field | Notes |
|-------|-------|
| `track_key` | Composite playback key (part of primary key with `user_id`) |
| `youtube_id` | User’s preferred YouTube embed id for this track (optional). Set via **`PATCH /api/tracks/youtube`**, playlist add/play auto-sync, and returned on **`GET /api/tracks/stats`** |
| `youtube_id_user_set` | **`true`** when the user saved **`youtube_id`** via the override dialog (including **Use Discogs match**). **`false`** when the app wrote **`youtube_id`** (add-to-playlist Discogs default, playlist play-time Discogs sync). New column defaults **`false`**; playlist play / override dialog correct stale rows over time. Auto-sync skips rows with **`youtube_id_user_set: true`** |
| `track_title`, `track_position`, `instance_id` | Denormalized for display |
| `artist`, `release_title` | Optional display metadata |
| `play_count` | User started playback (row click, queue, skip, auto-advance) — once per active track session |
| `listen_count` | ≥ **30s** continuous playback in one session, or embed ended before 30s (short tracks) |
| `last_played_at` / `last_listened_at` | Updated when the matching counter increments |

Client writes via **`POST /api/tracks/record`** (`event`: **`play`** \| **`listen`**) and **`PATCH /api/tracks/youtube`** (explicit embed override — upserts row metadata + **`youtube_id`** without incrementing counters; send **`youtube_id: null`** to clear an override; Zod in [`userTrack.schemas.ts`](../../src/lib/validation/userTrack.schemas.ts)); reads via **`GET /api/tracks/stats?keys=`** (comma-separated **`track_key`** list, max 100; each row includes **`play_count`**, **`listen_count`**, **`youtube_id`**, **`youtube_id_user_set`**) — release modal via **`useTrackStatsQuery`** in [`useReleaseModalPlayback.hook.ts`](../../src/components/ReleaseModal/useReleaseModalPlayback.hook.ts); global queue embed resolution via **`usePlaybackTrackYoutubeOverrides`** (stats keys = **upcoming queue** rows plus the **currently playing** track — the active row is not stored in **`session.queue`**) + [`useTrackStatsQuery`](../../src/hooks/queries/useTrackStatsQuery.ts). Override saves use **`useSaveTrackYoutubeOverrideMutation`** ([`useTrackStatsMutations.ts`](../../src/hooks/mutations/useTrackStatsMutations.ts)) with **`meta.invalidates`** → **`TrackStatsQueryKeys`**. Dashboard leaderboards: **`GET /api/dashboard/top-tracks?limit=`** ( **`fetchTopUserTracks`** in [`user-track.server.ts`](../../src/lib/user-track.server.ts) — parallel **`play_count`** / **`listen_count`** queries; each row includes optional **`release_thumb`** from a single batched **`crate_releases`** lookup for all distinct **`instance_id`** values on both leaderboards). UI may still prefer live collection art via **`useAllReleases()`**. Playback wiring: [`userTrackRecording.ts`](../../src/utils/userTrackRecording.ts) + [`TrackStatsRecorder`](../../src/components/TrackStatsRecorder/TrackStatsRecorder.component.tsx) (binds **`useRecordTrackEventMutation`**). Constants **`TRACK_LISTEN_MIN_MS`** (30_000) and **`USER_TRACK_STATS_KEYS_MAX`** (100) in [`userTrack.ts`](../../src/utils/userTrack.ts); client requests cap via **`normalizeTrackStatsKeys`** (optional **`prioritizeKeys`** when capping) in [`useTrackStatsQuery`](../../src/hooks/queries/useTrackStatsQuery.ts). Cache helpers: [`trackStatsQueryCache.ts`](../../src/utils/trackStatsQueryCache.ts). Rows delete with **Clear stored data** (**`User`** cascade). Override-only upserts (no prior play/listen) are covered by [`user-track.server.spec.ts`](../../src/lib/user-track.server.spec.ts) and [`src/app/api/tracks/youtube/route.spec.ts`](../../src/app/api/tracks/youtube/route.spec.ts); modal **`track_key`** wiring by [`useReleaseModalPlayback.hook.spec.tsx`](../../src/components/ReleaseModal/useReleaseModalPlayback.hook.spec.tsx).

**Product analytics tables (removed):** Migration [`20261125210000_drop_product_analytics`](../../prisma/migrations/20261125210000_drop_product_analytics/migration.sql) drops **`product_analytics_events`** and **`product_analytics_daily_rollups`**. They are **not** in [`contract.prisma`](../../src/prisma/contract.prisma) after the P8 contract port. GTM/consent client code may still exist under [`src/analytics/`](../../src/analytics/); ingest/cron/admin rollup routes are not on the contract ORM until a future design reintroduces persistence.

## Local database

Vercel exposes **`DATABASE_URL`** per deployment target: **Preview/Development** share the non-prod Postgres (use this for local work against staging); **Production** is separate. There is no fourth “staging” env in Vercel—the **`staging`** git branch deploys to **Preview**.

For local dev against the staging database:

```bash
pnpm db:pull:staging    # writes preview DATABASE_URL to .env.local
pnpm db:verify          # confirm contract matches DB
pnpm dev                # app uses .env.local
```

**`db:pull:dev`** pulls the **Development** target (same **`DATABASE_URL`** as Preview on this project). **`db:pull:prod`** stamps **`FMD_DATABASE_TARGET=production`** and enables the local mutation guard — use only for **read-only** **`db:verify`** / **`migration status`** / preflight, not for DDL.

**Commit** [`src/prisma/contract.json`](../../src/prisma/contract.json) and [`src/prisma/contract.d.ts`](../../src/prisma/contract.d.ts) (regenerated by **`pnpm contract:emit`**).

**Vercel builds** run **`pnpm contract:emit`** then **`next build`** ([`package.json`](../../package.json)). Run **`pnpm db:migrate:deploy`** against each environment when graph migrations are pending. Preview and Production use **separate** Prisma Postgres instances.

CI runs **`pnpm tsc:ci`** ( **`contract:emit`** + strict **`tsc`**) before tests ([`platform.md`](platform.md)).

## API routes

| Route | Methods | Purpose |
|-------|---------|---------|
| `/api/crates` | GET, POST | List/create crates for authenticated user; GET returns crates ordered **name ascending** (`releaseCount` and up to three `previewThumbs` per crate). Pass **`?all=true`** to return up to **`CRATE_LIST_ALL_MAX`** (500) crates in one page (used by the client crate list) |
| `/api/crates/[id]` | GET, PATCH, DELETE | Single crate CRUD; can toggle `private`, update `username`; GET returns releases ordered by **`sort_order`** plus **`markers[]`**. Pass **`?all=true`** to return up to **`CRATE_DETAIL_ALL_MAX`** (10,000) releases in one page |
| `/api/crates/[id]/layout` | PUT | Atomically replace crate layout (release order + set markers) |
| `/api/crates/[id]/releases` | GET, POST, PATCH | List/add releases; bulk clear packed (`clear_found`); new releases prepend at min **`sort_order` − 1000** |
| `/api/crates/[id]/releases/[releaseId]` | PATCH, DELETE | Mark packed / remove release from crate |
| `/api/crates/membership/[instanceId]` | GET | Crate ids containing a collection release (`instance_id`) for the authenticated user |
| `/api/crates/membership/[instanceId]` | PUT | Set crate membership for a release in one request (`{ crateIds, release }`) |
| `/api/crates/public/[id]` | GET | Public crate payload (no auth required when not private); releases ordered by **`sort_order`** only (no markers). Pass **`?all=true`** for a single full payload (up to **`CRATE_DETAIL_ALL_MAX`**) |
| `/api/crates/migrate` | POST | Bulk import legacy localStorage releases into the user's default crate (`{ releases }`, max **`LEGACY_CRATE_MIGRATE_MAX`**); resolves the target crate via **`isDefault: true`**, then the first crate by name when none is marked default |
| `/api/crates/sync` | POST | Sync local crate state with server; blocks bulk deletes above 50% unless **`force=true`** (structured **`crate_sync_force_override`** log + audit metadata) |
| `/api/tracks/record` | POST | Record **`play`** or **`listen`** for a track (`userTrackRecordBodySchema`) |
| `/api/tracks/stats` | GET | Batch stats for **`?keys=`** (comma-separated **`track_key`**) |
| `/api/tracks/youtube` | PATCH | Per-track YouTube embed override (**`userTrackYoutubeOverrideBodySchema`**) |
| `/api/youtube/oembed` | GET | YouTube oEmbed title + channel for **`?video_id=`** (verified session; query Zod in [`youtube.schemas.ts`](../../src/lib/validation/youtube.schemas.ts); server fetch [`fetchYoutubeOembedMetadata`](../../src/lib/youtube-oembed.server.ts); **`404`** when oEmbed has no row). Powers **`TrackYoutubeOverrideVideoMeta`** via **`useYoutubeOembedQuery`**. Co-located [`route.spec.ts`](../../src/app/api/youtube/oembed/route.spec.ts) mocks **`fetchYoutubeOembedMetadata`**. |
| `/api/crates/health` | GET | Admin-only DB diagnostics (connection, **`databaseHost`**, **`crateTableAccessible`** / **`crateCount`**, pool/query stats). Contract: [`route.spec.ts`](../../src/app/api/crates/health/route.spec.ts) |
| `/api/dashboard/most-crated` | GET | Aggregated stats |
| `/api/admin/stats` | GET | Admin-only aggregates (users, crates, releases, crate feature adoption, **engagement**, **account preferences** (filter persistence, analytics consent, themes, default view, saved filter views)) |
| `/api/admin/users/[username]` | GET | Admin-only lookup for a Discogs username: account metadata, preferences summary, crate totals, activity, analytics counts, and recent crates |
| `/api/auth/clear-data` | POST | Delete authenticated user's **`User`** row (cascades crates/playlists) and clear session cookies |
| `/api/user/preferences` | GET, PATCH | Read/update authenticated user's preferences JSON |

All mutating crate routes require a verified OAuth session via **`getVerifiedUserFromRequestWithRateLimit`** ([`src/lib/api-helpers.ts`](../../src/lib/api-helpers.ts)) and scope queries by **`identity.id`** from Discogs—never by the **`discogs_user_id`** cookie alone.

**Request validation:** Zod schemas live under [`src/lib/validation/`](../../src/lib/validation/). API routes use [`parseRequestBody`](../../src/lib/validation/parseRequestBody.ts) where applicable. Schemas cover crate CRUD/layout/sync/migrate (**`crateLegacyMigrateBodySchema`**), membership PUT (**`setReleaseCrateMembershipBodySchema`**), release batch (**`releaseBatchBodySchema`** in [`release.schemas.ts`](../../src/lib/validation/release.schemas.ts)), user preferences, collection note/rating writes, crate release snapshots, admin user lookup (form + route username check), YouTube oEmbed query (**`youtubeOembedQuerySchema`** / **`youtubeVideoIdSchema`** in [`youtube.schemas.ts`](../../src/lib/validation/youtube.schemas.ts)), and form inputs. **React Hook Form** pairs with **`@hookform/resolvers/zod`** by default; some P8 forms use in-repo [`zodFormResolver`](../../src/lib/validation/zodFormResolver.ts) (crate rename, release-notes editors/scratchpads, crate set notes, layout marker labels, donate checkout) — see [conventions.md → RHF + Zod](conventions.md#react-hook-form--zod-typing-non-negotiable). Prefer extending those schemas (and route/form specs) over ad-hoc validation—keep forgiving parsers for stored/read paths (e.g. **`parseUserPreferences`**, localStorage filters).

**Pagination:** Crate list/detail/public GET handlers accept **`?all=true`**. [`getPaginationParams(request, { allMaxTake })`](../../src/lib/api-helpers.ts) and [`wantsAllResults`](../../src/lib/api-helpers.ts) return a single page capped by **`CRATE_LIST_ALL_MAX`** / **`CRATE_DETAIL_ALL_MAX`**; client helpers in [`src/api/endpoints/crates.ts`](../../src/api/endpoints/crates.ts) use **`?all=true`** instead of client-side pagination loops.

Authenticated crate handlers return **`privateRouteJson`** / **`createErrorResponse`** ([`src/lib/private-route-response.ts`](../../src/lib/private-route-response.ts), [`src/lib/api-helpers.ts`](../../src/lib/api-helpers.ts)). With **`cacheComponents`**, do **not** add **`export const dynamic = "force-dynamic"`** — cookie/session access keeps handlers dynamic automatically. See [platform.md](platform.md) (**Private session API responses**).

**`/api/crates/health`** is admin-only ([`verifyAdminFromRequest`](../../src/lib/admin-helpers.ts), same OAuth verification as **`/api/admin/stats`**). Returns JSON diagnostics: Prisma connectivity, sanitized **`databaseHost`** (from **`DATABASE_URL`**), **`crateTableAccessible`** / **`crateCount`**, optional pool/query/audit stats when **`DB_ENABLE_DIAGNOSTICS=true`**. Query failures return **500** and redact **`password`** / **`DATABASE_URL`** in **`error`** ([`route.spec.ts`](../../src/app/api/crates/health/route.spec.ts)). A failed crate count stays **200** with **`crateTableAccessible: false`**. Use after deploy or migration issues — Production and Preview use separate Postgres instances.

## Public community stats

Aggregate community totals for the public footer (six metrics in a 3×2 grid at tablet+, display order: collectors → crate/release totals → track totals) are loaded server-side via [`src/lib/public-stats.server.ts`](../../src/lib/public-stats.server.ts): one **`queryRawRows`** round trip against Postgres table names from the contract **`@@map`** — **`"crates"`**, **`"crate_releases"`**, and **`"user_tracks"`** — cached for five minutes with `unstable_cache`. **`totalTracksSaved`** counts **`user_tracks`** rows where **`youtube_id IS NOT NULL`**; **`totalTrackPlays`** is **`SUM(play_count)`** on **`user_tracks`**; **`totalCollectors`** is distinct **`user_id`** on **`crates`**. No auth required; if the database is unavailable the stats block is omitted.

## Public crates

When **`private: false`**, [`src/lib/public-crate.server.ts`](../../src/lib/public-crate.server.ts) and [`src/lib/public-crate-query.server.ts`](../../src/lib/public-crate-query.server.ts) load crate metadata and releases for SSR/SEO on **`/crate/[id]`**. Public routes validate crate IDs with [`isValidCrateId`](../../src/lib/crate-id.ts) (UUID) before querying; [`findPublicCrateById`](../../src/lib/public-crate-query.server.ts) resolves **`private: false`** rows by **`id`** (logs **`public_crate_ambiguous_id`** if more than one match). **`getPublicCrateMetadataForPage`** returns **`null`** on Postgres errors so **`generateMetadata`** and build prerender fall back instead of failing the deploy. **`getPublicCrateIdsForStaticGeneration()`** (cached, default **`PUBLIC_CRATE_STATIC_PARAMS_LIMIT`** = 100 recent public crates) feeds public crate URLs in [`sitemap.ts`](../../src/app/sitemap.ts). **`generateStaticParams`** on [`/crate/[id]/page.tsx`](../../src/app/crate/[id]/page.tsx) passes **`PUBLIC_CRATE_BUILD_PRERENDER_LIMIT`** (25) so production builds do not open too many Postgres connections while pre-rendering metadata. Remaining public crate URLs still render on demand. **`mergePublicCrateStaticParamIds`** prepends the latest public crate for **[`PUBLIC_SHARE_CANONICAL_OWNER_USERNAME`](../../src/constants/publicShare.constants.ts)** (`wadehammes`) plus **[`LOGIN_DEMO_PUBLIC_CRATE_ID`](../../src/constants/publicCrate.constants.ts)** during **`next build`** / E2E so **`generateStaticParams`** satisfies Next.js Cache Components (see [empty `generateStaticParams`](https://nextjs.org/docs/messages/empty-generate-static-params)). Owner seeds come from [`public-share-canonical-owner.server.ts`](../../src/lib/public-share-canonical-owner.server.ts); Postgres errors there return **`[]`** (Sentry **`reportInfrastructureFailure`**) so **`/`** does not 500 when the home page awaits **`resolvePublicShareMarketingPaths`**. [`listPublicCrateStaticParamFallbackIds`](../../src/lib/public-crate.server.ts) / the playlist twin wrap the same owner helpers so a failed recent-list query does not rethrow during the static-generation **`catch`** — production builds still get demo share ids via **`listE2ePublicCrateStaticParamIds`** when merged fallbacks would otherwise be empty. Public playlists mirror the same owner lookup in [`public-playlist.server.ts`](../../src/lib/public-playlist.server.ts). [`resolvePublicShareMarketingPaths`](../../src/lib/public-share-marketing-paths.server.ts) feeds the home login teaser from owner rows when available; missing seeds fall back to **[`HOME_SAMPLE_PUBLIC_PLAYLIST_PATH`](../../src/constants/publicPlaylist.constants.ts)** and omit the crate teaser link. [`sitemap.ts`](../../src/app/sitemap.ts) omits E2E demo share ids only. During **`next build`**, [`db.ts`](../../src/lib/db.ts) caps the pg pool at **1** connection per worker when **`NEXT_PHASE=phase-production-build`**. Public API responses strip private collection fields (`notes`, `rating`, `date_added`) via [`toPublicReleaseSnapshot`](../../src/lib/release-data-validation.ts) before returning `release_data`. OG images: [`src/app/api/og/crate/[id]/route.tsx`](../../src/app/api/og/crate/[id]/route.tsx).

If **`username`** is missing on an older public crate, the public API may backfill from the viewer's cookie when they own the crate.

Unavailable shares (**`private: true`**, deleted row, or unknown id) are invisible to **`findPublicCrateById`** / public playlist queries — App Router **`notFound()`** + segment **`not-found.tsx`** present **[`PublicShareUnavailablePage`](../../src/components/PublicShareUnavailable/PublicShareUnavailablePage.component.tsx)** (see [patterns.md → Crates → Public view](patterns.md#crates) and [components.md → Client page shells](components.md#client-page-shells)).

## Client integration

- **`CrateProvider`** + **`useCrateMutations`** ([`src/hooks/mutations/useCrateMutations.ts`](../../src/hooks/mutations/useCrateMutations.ts)) call the crate API via **`api.*`** in [`src/api/urls.ts`](../../src/api/urls.ts) — including **`api.migrateLegacyCrate`**, **`api.releaseCrateMembership`**, and **`api.setReleaseCrateMembership`**.
- **`useCrateMigration`** handles legacy localStorage → server migration on login via **`useMigrateLegacyCrateMutation`** → **`POST /api/crates/migrate`** (one request, then invalidates crate queries).
- **Client crate fetches:** [`fetchCrates`](../../src/api/endpoints/crates.ts), [`fetchCrate`](../../src/api/endpoints/crates.ts), and [`fetchPublicCrate`](../../src/api/endpoints/crates.ts) request **`?all=true`** so the UI loads full lists in one round trip.

## Auditing

[`src/lib/db-audit.ts`](../../src/lib/db-audit.ts) supports audit logging where enabled; see usage in crate route handlers.

## Local database URL

Set **`DATABASE_URL`** in **`.env.local`** (from Vercel dashboard or local Postgres). Never commit credentials. Root [README.md](../../README.md) covers Vercel setup.
