# Brand: FilterMyDisco.gs

Voice, **color behavior**, and **label grammar** for marketing and app chrome. Technical token names and primitive boundaries live in **[design-tokens.md](./design-tokens.md)**.

## Idea and tone

- **Idea:** The collection is inspectable infrastructure—filters, Ask, cache, and playback—not lifestyle marketing.
- **Genre:** Atmospheric surface, technical voice (plain nouns, named product features: **Collection Ask**, crates, playback queue).
- **Accuracy:** Short taglines may omit “Discogs”; metadata, legal, and SEO copy should name Discogs where accuracy matters.

## Color voice

- **User-owned palette** — Settings theme picker drives `data-theme`. Each palette adjusts `--background`, pills, and gradients in `src/styles/themes/*`. Do not replace the product with a single fixed brand palette in code.
- **Semantic first** — UI reads `--foreground`, `--muted-foreground`, `--border`, `--primary`, `--link`, status hues (`--destructive`, `--success`, `--warning`), and surface steps (`--card`, elevated mixes). Avoid hard-coded hex in components; chart fallbacks are the rare exception.
- **Links and focus** — Inline actions and keyboard rings follow `--link` / `--ring` (aliased in [`colors.css`](src/styles/themes/colors.css)) so contrast stays coherent across palettes.
- **On-filled surfaces** — Buttons and pills use `--on-primary`, `--on-destructive`, `--on-success`, etc., on solid fills for WCAG-aligned pairs per theme.
- **Atmosphere without noise** — Gradients and microdot patterns ([`theming.css`](src/styles/global/theming.css), [`patterns.module.css`](src/styles/modules/patterns.module.css)) support depth; marketing heroes use real product UI previews, not decorative fake controls.

## Section labels

| Context                                                     | Class / component          | Module                                                                                       |
| ----------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------- |
| Public marketing (About, Contact, donation)                 | `marketingSectionLabel`    | [`marketing-labels.module.css`](src/styles/modules/marketing-labels.module.css)              |
| Logged-in section lead-ins (dashboard heroes, health cards) | `appsectionlabel`          | same (`composes: appsectionlabel` — lowercase selector)                                      |
| Form controls, crate menus, dense table column heads        | `.label` in field-label    | [`field-label.module.css`](src/styles/modules/field-label.module.css) — uppercase mono       |
| Nav wordmark                                                | `typography.siteWordmark`  | [`typography.module.css`](src/styles/modules/typography.module.css) — small-caps header only |
| Literal / syntax chips                                      | `Badge` `variant="syntax"` | [`src/ui/Badge`](src/ui/Badge/Badge.component.tsx)                                           |

**Do not** add new uppercase tracked mono eyebrows on marketing or dashboard section intros. **Do not** use fake interactive chips on pre-auth heroes—the product preview carries UI proof.

## Typography voice

- **DM Sans** — body and headings (`--font-family-body`, `--font-family-heading`).
- **JetBrains Mono** — metadata, numerics, form field labels, toast and badge chrome (`--font-family-meta`). Not for section titles or long prose.

## Copy locks

- Landing strings: [`loginPageCopy.registry.ts`](src/constants/loginPageCopy.registry.ts), feature rows in [`loginFeatures.constants.ts`](src/constants/loginFeatures.constants.ts).
- **`SITE_TAGLINE`** — short headline.
- **`SITE_HERO_LEAD`** — one sentence on filters, **Collection Ask**, in-app playback; every verb needs a clear object.

## Layout and chrome floors

Aligned with [design.md](./design.md) (kept as the minimal agent lock):

- Logged-in sticky header: backdrop blur + `border-bottom` on `var(--border)`. Public `PublicPageHeader`: blur, no bottom border. `FiltersBar` keeps its own row separator.
- `html` / `body`: `overflow-x: clip` — do not clip `PublicAuthLayout` shells (axe scrollable-region rules).
- Button transitions: `--transition-button` lists explicit properties only.

## Motion

Respect `prefers-reduced-motion`. Avoid `transition: all`. Use existing `--transition-*` tokens.

## Variants

None at the brand layer. Theme variants stay in Settings; amend this file (and `design.md` when the one-page lock must stay in sync) for cross-theme voice changes.

## Related docs

- **[design-tokens.md](./design-tokens.md)** — tokens, primitives, integration workflow
- **[docs/handbook/design-system.md](docs/handbook/design-system.md)** — engineering handbook chapter
- **[docs/handbook/conventions.md](docs/handbook/conventions.md)** — Typography and user-facing copy sections
