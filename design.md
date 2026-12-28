# Design: FilterMyDisco.gs

Locked product voice and layout floors for marketing and app chrome (one-page agent lock). **Capstone split:** **[design-tokens.md](./design-tokens.md)** (tokens + primitive boundaries; not `DESIGN.md` — case collision with this file), **[BRAND.md](./BRAND.md)** (color voice + label grammar), **[docs/handbook/design-system.md](docs/handbook/design-system.md)** (`src/ui` engineering rules). FMD keeps the `data-theme` palette picker; these files govern typography grammar and layout floors, not a single color theme.

## System

- **Idea:** The collection is inspectable infrastructure—filters, Ask, cache, and playback—not lifestyle marketing.
- **Genre / tone:** Atmospheric surface, technical voice (plain nouns, named product features).
- **Themes:** User-selected palettes in `src/styles/themes/*` (`--primary`, `--link`, `--foreground`, …). Do not replace with a single marketing palette.
- **Fonts:** DM Sans (`--font-family-body`, `--font-family-heading`); JetBrains Mono (`--font-family-meta`) for metadata, numerics, and **form field labels** only—not section titles.

## Section labels

| Context                                                     | Class                             | Module                                                  |
| ----------------------------------------------------------- | --------------------------------- | ------------------------------------------------------- |
| Public marketing (About, Contact, donation)                 | `marketingSectionLabel`           | `src/styles/modules/marketing-labels.module.css`        |
| Logged-in section lead-ins (dashboard heroes, health cards) | `appsectionlabel`                 | same (`composes: appsectionlabel` — lowercase selector) |
| Form controls, crate menus, dense table column heads        | `field-label.module.css` `.label` | Uppercase mono (unchanged)                              |
| Nav wordmark                                                | `typography.siteWordmark`         | Small-caps header only                                  |

Do not add uppercase tracked mono “eyebrows” on new marketing or dashboard section intros. Do not use fake interactive chips on pre-auth heroes—the product preview carries UI proof.

## Copy

- Landing strings: `src/constants/loginPageCopy.registry.ts`, feature rows in `loginFeatures.constants.ts`.
- **`SITE_TAGLINE`:** Short headline; name Discogs in metadata/description where accuracy matters.
- **`SITE_HERO_LEAD`:** One sentence—filters, **Collection Ask** (describe what you want to find), in-app playback; every verb needs a clear object.

## Layout floors

- Logged-in main sticky header (`.layout-sticky-header`): backdrop blur and `border-bottom` on `var(--border)`. Public marketing header (`PublicPageHeader` `.header`): backdrop blur, no bottom border. `FiltersBar` keeps its own row separator.
- `html` and `body`: `overflow-x: clip` (`src/styles/global/reset.css`). Do not clip `PublicAuthLayout` shells (axe scrollable-region rules).
- Button transitions: `--transition-button` lists explicit properties only (`src/styles/themes/base.css`).
- Marketing layout grids and `data-theme` switcher: preserved unless this file is amended.

## Motion

- Respect `prefers-reduced-motion`; avoid `transition: all`. Match existing `--transition-*` tokens.

## Exports

Token source of truth remains `src/styles/themes/` (`base.css`, `colors.css`, per-theme files). Section label roles live in `marketing-labels.module.css`. Handbook: [design-system.md](docs/handbook/design-system.md), [conventions.md](docs/handbook/conventions.md) (Typography, User-facing copy).

## Variants

None. Theme variants stay in Settings; amend this file for voice changes that apply across themes.
