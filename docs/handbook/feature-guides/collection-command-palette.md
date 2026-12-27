# Collection command palette (v1)

**Ask** on `/collection`: type what you want in plain language, preview the result, then apply filters, save a view, or create a crate—including AI-assisted **set lists** when your brief sounds like a timed set or venue arc.

**Maintainers:** Set-list gateway depth lives in [Set-list AI gateway](#set-list-ai-gateway-prompts-catalog-validation). Filter regressions without the gateway: [collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md). Set-list matrix: [collection-command-set-list-prompt-scenarios.md](collection-command-set-list-prompt-scenarios.md).

## What users experience

- Open from the collection **Ask** chip or mobile menu (**⌘⇧K**). **Escape** closes the palette unless a stacked dialog (release modal, pick-report) is open.
- Enter a command → **Run** → preview: either a match count with filter facts, or an ordered set-list with energy role pills (open, ramp, peak, close).
- From preview: **Apply filters**, **Save view**, **Create crate**, or **Create set crate** (set-list). Example prompts and **Recent** commands reduce retyping.
- **Report command issue** (footer) or **Report pick** (set-list row) sends feedback for triage.
- When **`GlobalPlaybackDock`** is visible, the palette stacks above the mini player (`z-index` above **`--z-9-playback-dock`**) and the dialog inset shrinks by **`--release-mini-player-stack-offset`** so prompts and examples are not covered.

## Moving parts

| Piece | Role |
| ----- | ---- |
| [`CollectionCommandPalette`](../../src/components/CollectionCommandPalette/CollectionCommandPalette.component.tsx) + [`useCollectionCommandPalette`](../../src/hooks/useCollectionCommandPalette.hook.ts) | UI, interpret, preview, crate/view actions |
| [`POST /api/collection/interpret-prompt`](../../src/app/api/collection/interpret-prompt/route.ts) | Auth, mode routing, AI Gateway |
| [`collection-command-interpret.server.ts`](../../src/lib/collection-command-interpret.server.ts) | Filter interpret + orchestration |
| [`collection-command-set-list.server.ts`](../../src/lib/collection-command-set-list.server.ts) | Set-list generate + sanitize |
| [`api.interpretCollectionCommand`](../../src/api/endpoints/collectionCommand.ts) | Client POST |

## Decisions & rationale

### Filter vs set-list routing

**Decision:** Pick mode with cheap heuristics first (set-list cues, then filter cues); only ambiguous prompts call a small gateway “mode classify” step.

**Why:** Most prompts are obviously “filter my collection” or “build me a set.” Skipping the catalog POST on filter-only paths saves tokens and latency.

**Why set-list heuristics before filter:** Openers like “Show me …” can still describe a timed set; we route those to set-list when duration/venue language matches.

### Filter path: LLM plus deterministic rules

**Decision:** Gateway returns structured filter intent, then [`applyCollectionCommandPromptRules`](../../src/utils/collectionCommandPromptRules.ts) rewrites years and include/exclude styles from the raw prompt.

**Why:** Year and negation bugs are high volume; rules are cheaper and more reliable than prompt tweaks alone. Matrix catalog: [collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md).

**Excludes in the UI:** `excludedStyles` sync with **Not:** pills on genre/style controls; preview copy uses an **excluding** tail so omit lists read clearly.

### Set-list path: catalog, gateway, then sanitize

**Decision:** Client sends up to **300** diversified candidate releases (full collection via cache when larger than memory). Server narrows by style constraints, compacts rows for the model, generates picks, then sanitizes roles and tag fit without a second gateway call (retry only if pick count is low).

**Why:** The model must only cite ids present in the **Collection:** block; covers and crate adds still resolve from the user’s inventory by id. Gateway design: [Set-list AI gateway](#set-list-ai-gateway-prompts-catalog-validation).

### Names for saved views and crates

**Decision:** Auto-name from AI suggestion, else compact filter label (year + styles/formats), else trimmed prompt—no modal when saving from the palette.

**Why:** Palette flow should stay one-shot; rename later in **Views** or **Crates**.

## Routes and env

**Route:** `POST /api/collection/interpret-prompt` (auth required).

| Request | Response |
| ------- | -------- |
| `prompt` (+ optional `collectionStyleTags`, `collectionFormatTags`) | `{ mode: "filter", intent }` |
| Set-list also sends `candidates` (catalog rows) | `{ mode: "setList", setList }` |

**Env:** `AI_GATEWAY_API_KEY`, `COLLECTION_COMMAND_AI_MODEL`, `COLLECTION_COMMAND_SET_LIST_AI_MODEL` — [platform.md → Environment variables](../platform.md#environment-variables).

**Filter POST (client):** When heuristics say filter, the hook omits `candidates` and sends facet tags only. Set-list and ambiguous prompts send the full catalog payload. Facet lines in the gateway system prompt come from [`formatCollectionCommandFilterFacetSystemLines`](../../src/utils/collectionCommandFilterInterpretFacets.ts).

**Server tests:** [`collection-command-interpret.server.spec.ts`](../../src/lib/collection-command-interpret.server.spec.ts), [`collection-command-set-list.server.spec.ts`](../../src/lib/collection-command-set-list.server.spec.ts), [`interpret-prompt/route.spec.ts`](../../src/app/api/collection/interpret-prompt/route.spec.ts).

## Set-list AI gateway (prompts, catalog, validation)

Set-list is the **token-heavy** path on Collection Ask. This section is the source of truth for **what the model sees**, **what we validate afterward**, and **why** — including pick-report triage ([platform.md → Sentry runbook → Collection Ask feedback triage](../platform.md#sentry-runbook)). Filter interpret has its own deterministic layer; see [collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md).

### Goals

| Goal | How we achieve it |
| ---- | ----------------- |
| Curate **only releases the user owns** | Client POST **`candidates`**; gateway **`Collection:`** block lists those rows; picks are **`releaseId`** only (preview/crates resolve art from IndexedDB / **`allReleases`**). |
| Match **brief mood and tags**, not just a dramatic arc | System prompt: **brief fit over arc novelty**; **`buildCollectionCommandSetListStyleConstraints`** + **Style rules** user block; style matching in **`sanitizeCollectionCommandSetListRecommendation`**. |
| Correct **energy progression** without confusing genre | **`role`** = open / ramp / peak / pivot / close (**energy slot**). UI pills + **`normalizeCollectionCommandSetListRolesByPosition`** enforce placement; genre complaints → **`pick_wrong_fit`**, not **`pick_wrong_role`**. |
| Control cost | Skip catalog POST when heuristics say **filter**; compact catalog columns; **split models** (cheap filter/classify vs stronger set-list). |
| Safe failure | Structured output + **`parseCollectionCommandSetListFromLlm`**; one retry when pick count is under minimum; **502** clears stale preview in the hook. |

### Gateway calls per interpret

```mermaid
flowchart TD
  prompt[User prompt]
  heur[resolveCollectionCommandHeuristicMode]
  classify[Mode classify gateway]
  filter[Filter interpret gateway]
  setlist[Set-list generate gateway]

  prompt --> heur
  heur -->|setList| setlist
  heur -->|filter| filter
  heur -->|ambiguous| classify
  classify -->|setList| setlist
  classify -->|filter| filter
```

| Step | Module | Model resolver | Typical input size |
| ---- | ------ | -------------- | ------------------ |
| Mode classify (only when heuristics miss) | [`collection-command-mode.server.ts`](../../src/lib/collection-command-mode.server.ts) | [`resolveCollectionCommandModelId`](../../src/lib/collection-command-model-id.server.ts) | Small system + raw prompt |
| Filter intent | [`collection-command-interpret.server.ts`](../../src/lib/collection-command-interpret.server.ts) | Same | System (year/sort rules) + raw prompt → then **`applyCollectionCommandPromptRules`** |
| Set-list generate | [`collection-command-set-list.server.ts`](../../src/lib/collection-command-set-list.server.ts) | [`resolveCollectionCommandSetListModelId`](../../src/lib/collection-command-model-id.server.ts) | System + **user brief + pick bounds + Style rules + Collection** (up to **300** rows) |

**Model split (key decision):** Filter and mode classify default to **`openai/gpt-4o-mini`** (`COLLECTION_COMMAND_AI_MODEL`). Set-list defaults to **`openai/gpt-4.1-mini`** (`COLLECTION_COMMAND_SET_LIST_AI_MODEL`), with fallback order **set-list env → shared env → default**. Set-list needs stronger instruction-following on long catalog + JSON; filter input is smaller and heavily post-processed. See [platform.md → Environment variables](../platform.md#environment-variables).

**AI SDK pattern (key decision):** Collection Ask stays on one-shot **`generateText`** + **`Output.object()`** structured output — not **`ToolLoopAgent`** or **`useChat`** — because interpret is a single JSON payload with no tool loop ([`collection-command-gateway.server.ts`](../../src/lib/collection-command-gateway.server.ts)). That module centralizes AI Gateway **`providerOptions`**: **`tags`** (`feature:collection-ask` + operation), optional **`user`** / hashed **`safetyIdentifier`** ([`collection-command-gateway-telemetry.server.ts`](../../src/lib/collection-command-gateway-telemetry.server.ts)) from the verified session, optional **`models`** fallbacks from env, and AI SDK **`telemetry.functionId`** per operation. Each call records **duration** and **token usage** on the active Sentry span; mode classify fallbacks (empty output, parse fail, gateway error) set **`collection_command.mode.classify_fallback`** + reason. Ops: **`scripts/recommend-collection-command-gateway-env.sh`** prints suggested fallback env lines; set them in Vercel for production/preview. Local debug: JSON lines for gateway success/failure and classify fallback when **`COLLECTION_COMMAND_GATEWAY_DEBUG=1`** or in **`next dev`** ([`collection-command-env-debug.server.ts`](../../src/lib/collection-command-env-debug.server.ts) — same pattern as set-list catalog debug).

### Set-list user message composition

Built in **`recommendCollectionCommandSetList`**; copy uses **collection** wording (**`Collection:`** block), not “shelf” or “catalog”, so the model aligns with user-facing Ask language.

| Block | Source | Purpose |
| ----- | ------ | ------- |
| **User brief** | Raw POST **`prompt`** | Venue, mood, duration, explicit pick count, etc. |
| **Pick count** | [`formatCollectionCommandSetListPickBoundsForPrompt`](../../src/utils/collectionCommandSetListPickBounds.ts) | Min/max picks, duration-derived targets, exact N when parsed from prompt. |
| **Style rules** | [`formatSetListStyleConstraintsForPrompt`](../../src/utils/collectionCommandSetListRecommendation.ts) | **Per-request** dominant/accent/electronic/exclude tags grounded in this collection’s vocabulary. |
| **Collection** | [`formatSetListCatalogForModel`](../../src/utils/formatSetListCatalogForModel.ts) on **`catalogForModel`** | Pipe table of candidate releases the model may cite. |

Optional **retry** suffix appends when the first structured output fails pick-count validation.

### System prompt vs Style rules (no duplication)

**Decision:** Static, always-true instructions live in **`buildSetListSystemPrompt`**; brief-specific and collection-specific rules live only in the user **Style rules** block.

| Topic | System prompt | Style rules (user message) |
| ----- | ------------- | -------------------------- |
| **role ≠ Discogs genre**; brief fit over arc | Yes — explicit sentences | No (genre/tag fit via **`primaryStyles`**, **`includeStyles`**, electronic lists) |
| Role placement (open on 1, close only last, one peak, etc.) | Yes | No |
| Copy tone (terse rationale, no marketing hedge words) | Yes | Accent block adds **rationale** constraints when accents exist |
| **DJ / electronic only** | No — defer to Style rules | Yes when **`requireElectronic`** |
| **Listening / non-DJ mood-first** | No | Yes when **`requireElectronic`** is false |
| **Dominant vs accent** tags, ramp vs pivot next to accents | No | Yes when constraints extracted from brief |
| **Pick min/max** | Yes (schema + count) | Pick count block repeats bounds for emphasis |

Rationale: electronic and accent paragraphs are **long and conditional**; duplicating them in system burned tokens and let the model overweight static text over the actual brief. System instead says: *follow Style rules when present*.

### Role, brief, and pick reports

| Concept | Meaning | User sees | Report category when wrong |
| ------- | ------- | --------- | --------------------------- |
| **`role`** on a pick | Energy position in the **set arc** | Colored pill (OPEN, RAMP, …) | **`pick_wrong_role`** when placement/arc is wrong |
| **Genre / mood / tag fit** | Does this **release** match what they asked for? | Artist, title, Discogs tags (not always in Sentry) | **`pick_wrong_fit`** |
| **Should not be in set at all** | Wrong pool or hard exclude | — | **`pick_should_not_include`** |

**Key decision:** We tell the model that **`pivot`** / **`ramp`** describe **energy shifts**, not “this album is jazz/ambient.” That reduces misreports where users blame the pill label instead of tag mismatch. Post-LLM, **`coerceCollectionCommandSetListPickArc`** and **`normalizeCollectionCommandSetListRolesByPosition`** fix many arc issues without a second gateway call.

### Candidate pool: client POST vs server catalog

Two stages shrink what reaches the model while keeping enough diversity to satisfy the brief.

**Client (before POST):**

1. **`resolveCollectionCommandSetListCatalogSource`** — prefer persisted / IndexedDB cache when larger than in-memory **`allReleases`**.
2. **`buildCollectionCommandSetListCandidates`** — map releases to catalog rows + **`diversifyCollectionCommandSetListCandidates`** only (no mood/style narrowing on the client).
3. Caps: **`COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX`** (**300**) rows, **`COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX_PER_ARTIST`** (**3**) per artist.
4. POST also sends facet **`collectionStyleTags`** so the server can expand moods against the user’s real tag vocabulary.

**Server (inside `recommendCollectionCommandSetList`):**

1. **`buildCollectionCommandSetListStyleConstraints`** — primary/accent/include/exclude from prompt + facet **`collectionStyleTags`** (brief mood words — **ambient**, **chill**, **minimal**, **dark**, **psy**, **garage**, etc. — expand to collection style tags via [`collectionCommandSetListMoodStyleAffinities.ts`](../../src/utils/collectionCommandSetListMoodStyleAffinities.ts), aligned with the [PulseRoots](https://mendiak.github.io/pulse.roots/) electronic style tree; non-DJ listening briefs may implicitly exclude club **House** / **Tech House** when the prompt does not ask for them). Mood/style rules run **only here** (not duplicated in the browser bundle).
2. **`narrowCollectionCommandSetListCandidates`** — apply excludes; tighten includes when enough rows remain; else fall back to post-exclude pool.
3. **`catalogForModel`** — if narrowed count ≥ **`pickMin`**, use narrowed rows; else use full POST **`candidates`** (still client-capped at 300).

**Key decision:** **`parseCollectionCommandSetListFromLlm`** validates **`releaseId`** against **`catalogForModel`**, not the full POST pool. The model must not return ids that were omitted from **`Collection:`**. Preview still resolves covers from the wider collection when ids match user inventory.

### Catalog: wire fields vs model columns

POST **`candidates`** carry full row shape from [`mapDiscogsReleaseToSetListCatalogRow`](../../src/utils/mapDiscogsReleaseToSetListCatalogRow.ts) (including **`dateAdded`**, full format strings, label+catno). **`formatSetListCatalogForModel`** compacts for the gateway:

| Field on wire | In `Collection:` line | Omitted or trimmed | Why |
| ------------- | --------------------- | ------------------- | --- |
| **`releaseId`**, artist, title, year | Yes | — | Identity + era |
| genres, styles | Yes | Each column capped at **`COLLECTION_COMMAND_SET_LIST_CATALOG_TAG_MAX_CHARS`** (72) with ellipsis | Brief/tag matching without runaway tokens |
| formats | Yes | First **two** formats; strip **` [descriptions]`** bracket detail | Format rarely drives DJ sets; saves tokens |
| labels | Yes | **Primary label name** only (no catno) | Curation signal without catalog numbers |
| **`rating`** | Yes | — | Weak signal but cheap |
| **`dateAdded`** | **No** | Omitted | **`year`** covers era; ISO dates cost tokens per row × 300 |

Unit spec: [`formatSetListCatalogForModel.spec.ts`](../../src/utils/formatSetListCatalogForModel.spec.ts).

### Post-LLM deterministic stack

Order matters; all run without a second gateway call unless pick count fails.

1. **`parseCollectionCommandSetListFromLlm`** — schema + ids in **`catalogForModel`**.
2. **`sanitizeCollectionCommandSetListRecommendation`** — style constraints, dupes, bounds.
3. **`coerceCollectionCommandSetListPickArc`** — accent/ramp coherence with “next pick”.
4. **`normalizeCollectionCommandSetListRolesByPosition`** — open/close/peak placement.

**Filter path (contrast):** **`parseCollectionCommandIntentFromLlm`** → **`applyCollectionCommandPromptRules`** → **`sanitizeCollectionCommandIntent`**. We keep a detailed filter system prompt **and** deterministic rules because year/style parse bugs are high-volume; the LLM output is often rewritten. Set-list relies more on the single generate pass + sanitize because output is structural (ordered ids), not facet operators.

### Token budget (rough)

Largest cost is **`Collection:`** — up to **300** lines. Column trimming (format/label/date omission + genre/style char cap) reduces per-row size. Further levers if cost spikes: lower **`COLLECTION_COMMAND_SET_LIST_CANDIDATE_MAX`** (quality risk), tighter **`COLLECTION_COMMAND_SET_LIST_CATALOG_TAG_MAX_CHARS`**, or ops-side gateway budget / model env ([platform.md](../platform.md)).

**Local debug:** set **`COLLECTION_COMMAND_SET_LIST_DEBUG=1`** or run **`next dev`** — [`logCollectionCommandSetListGatewayContext`](../../src/lib/logCollectionCommandSetListGatewayContext.server.ts) logs catalog row/char counts and **`styleRuleCharCount`** (JSON line, no secrets).

### Tests and regression surfaces

| Area | Spec / doc |
| ---- | ---------- |
| Catalog formatting | [`formatSetListCatalogForModel.spec.ts`](../../src/utils/formatSetListCatalogForModel.spec.ts) |
| Style constraints / prompt fragments | [`collectionCommandSetListRecommendation.spec.ts`](../../src/utils/collectionCommandSetListRecommendation.spec.ts) |
| Filter prompt rules (no gateway) | [`collectionCommandPromptScenarioMatrix.ts`](../../src/utils/collectionCommandPromptScenarioMatrix.ts) + [collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md) |
| Set-list parse + Style rules (no gateway) | [`collectionCommandSetListPromptScenarioMatrix.ts`](../../src/utils/collectionCommandSetListPromptScenarioMatrix.ts) + [collection-command-set-list-prompt-scenarios.md](collection-command-set-list-prompt-scenarios.md) |
| Set-list model id resolution | [`collection-command-model-id.server.spec.ts`](../../src/lib/collection-command-model-id.server.spec.ts) |
| Set-list gateway recommend | [`collection-command-set-list.server.spec.ts`](../../src/lib/collection-command-set-list.server.spec.ts) |
| Interpret route | [`interpret-prompt/route.spec.ts`](../../src/app/api/collection/interpret-prompt/route.spec.ts) |

**Filter system prompt (token trim):** Year bound details lean on **`applyCollectionCommandPromptRules`**; the filter system prompt keeps schema hints + **`referenceDate`** and defers relative year rewrites to post-parse rules ([collection-command-prompt-scenarios.md](collection-command-prompt-scenarios.md)).

### Maintainers: changing prompts

1. Edit **`buildSetListSystemPrompt`** and/or **`formatSetListStyleConstraintsForPrompt`** — preserve the **system vs Style rules** split in the table above.
2. If **`Collection:`** columns change, update **`formatSetListCatalogForModel`**, its spec, and the **wire vs model** table in this section.
3. If validation pool changes, confirm **`catalogForModel`** passed into **`parseCollectionCommandSetListFromLlm`** matches the listing text.
4. Run **`pnpm lint:all`**; set-list-related **`pnpm test:changed`**.
5. Update [platform.md](../platform.md) env table only when model defaults or env names change.

## Client flow

[`useCollectionCommandPalette`](../../src/hooks/useCollectionCommandPalette.hook.ts) mounts on [`ReleasesClient`](../../src/components/ReleasesClient/ReleasesClient.component.tsx). Desktop **Ask** lives in [`CollectionSearchCommandSegment`](../../src/components/StickyHeaderBar/CollectionSearchCommandSegment.component.tsx) (open chip: visible **`COLLECTION_COMMAND_CHIP_LABEL`** plus visually hidden [`buildCollectionCommandOpenTooltip`](../../src/utils/buildCollectionCommandOpenTooltip.ts) for the shortcut — spec [`CollectionSearchCommandSegment.spec.tsx`](../../src/components/StickyHeaderBar/CollectionSearchCommandSegment.spec.tsx)); mobile uses the sparkles control in [`MobileMenuHeader`](../../src/components/StickyHeaderBar/MobileMenuHeader.tsx). Both respect **`collectionCommandPaletteEnabled`** and call [`openCollectionCommandPalette`](../../src/utils/collectionCommandPaletteBridge.ts).

### After Run

1. The hook stores **`previewSourcePrompt`**; editing the input clears preview when the trimmed query no longer matches (stale **Apply** / **Save view** guard).
2. Filter preview shows match count and facts (excludes prefixed with **excluding** in the tail line).
3. Set-list preview lists picks with role pills; **Create set crate** enables when every pick resolves in inventory.
4. **Save view** calls [`saveViewFromFilters`](../../src/hooks/useFilterViews.hook.ts) with no dialog.

**Examples** and **Recent** prompts shuffle on each open ([`buildCollectionCommandExamplePrompts`](../../src/utils/collectionCommandExamplePrompts.ts), [`collectionCommandPromptHistory`](../../src/utils/collectionCommandPromptHistory.ts)). Footer actions: **Start over**, **Clear recent**, **Report command issue**.

### Layout, focus, and mobile

Palette list layout, dotted row separators, docked preview actions, **Enter** / focus behavior, role pill colors, and release-modal stacking above the dialog are documented in [components.md → Collection command palette](../components-features.md#collection-command-palette) — not duplicated here.

### Feedback and triage

| Action | What happens |
| ------ | ------------- |
| **Report command issue** | Closes palette → Sentry dialog; optional **`POST /api/collection/command-feedback`**; tag `feedback_source:collection_command` |
| **Report pick** (set-list) | In-panel overlay; tag `feedback_source:collection_command_set_list_pick` |

Operator triage: [platform.md → Sentry runbook → Collection Ask feedback triage](../platform.md#sentry-runbook).

**Tests:** [`useCollectionCommandPalette.hook.spec.ts`](../../src/hooks/useCollectionCommandPalette.hook.spec.ts) — interpret outcomes (`canSaveFromPreview`, failed interpret **`interpretMutation.isError`**, whitespace guard), **`mod+shift+k`** shortcut open/close outside typing targets, **`clearPromptHistory`** while the palette is open, and **`openPalette`** no-op when **`collectionCommandPaletteEnabled`** is false in cached preferences; plus [`CollectionCommandPalette.spec.tsx`](../../src/components/CollectionCommandPalette/CollectionCommandPalette.spec.tsx) and pick-report specs under `CollectionCommandSetListPickReport*`. Filter exclude / **`ApplySessionFilters`** atom outcomes live in [`filters.sort.integration.spec.ts`](../../src/atoms/filters.sort.integration.spec.ts).


## Phase 2 (not in v1)

Create playlist from the same intent; rating and date-added filters; Settings shortcut recorder UI.