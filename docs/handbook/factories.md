# Test factories

Structured test data for Discogs releases, collections, and crates.

All factories live under **[`src/tests/factories/`](../../src/tests/factories/)** only. Specs and page objects import them by concrete path (e.g. `from "src/tests/factories/Release.factory"`). **No barrel `index.ts`.**

## Always use factories

**Default rule:** Any structured test data or mocked return value with a named type—domain entities, auth/session shapes, API payloads, nested objects—comes from a factory under **`src/tests/factories/`**, not an inline object literal in a spec or PO. This is a [Testing non-negotiable](conventions.md#non-negotiables-substantive-work-and-agents) alongside TDD and flat hook **`describe`** blocks—especially for **`src/hooks/*.hook.spec.ts(x)`** ([checklist](conventions.md#hook-and-feature-spec-checklist)).

- **PO `setupMocks()`**, hook specs, and route specs: **`mockResolvedValue(authStatusFactory.authenticated())`**, **`userPreferencesFactory.defaultsApiResponse()`**, **`verifiedDiscogsUserFactory.asVerifiedResult()`**, etc.—not `{ isAuthenticated: true, username: "testuser", … }`.
- **Preset methods** (`authenticated()`, `empty()`, `forUser()`, `dashboardDefaults()`, …) exist for repeated shapes; prefer them over copying literals across files.
- **Missing factory?** Add one (see [Adding a new factory](#adding-a-new-factory)) or extend an existing factory with a preset—do not leave inline mocks for types that appear in more than one test file.

**Exceptions (inline literals are fine):**

- **Exact route JSON assertions** where the test documents a specific HTTP response contract (status codes, error bodies, rate-limit headers).
- **Minimal non-domain stubs** (`{ count: 0 }` from Prisma mocks, `NextResponse.json({ error: "…" })`).
- **ORM delegate widening** in specs — use [`ormSelectRow`](../../src/tests/helpers/ormSelectRow.ts) (one intentional cast inside the helper), not inline **`as unknown as`** on factory rows.
- **Partial Prisma transaction clients** — [`crateLayoutPrismaTransaction.ts`](../../src/tests/helpers/crateLayoutPrismaTransaction.ts) presets, not ad-hoc **`as never`** stubs in every spec.
- **User-visible strings** duplicated in spec assertions (see [conventions.md → Testing](conventions.md#testing)—do not read literals back from the PO).

When adding a new **`AuthStatus`**, **`VerifiedUserResult`**, preferences wrapper, or similar field to a type, update the matching factory (and **`KeysMatch`** guard) in the same PR so tests stay typed.

## Base class

Every factory extends [`BaseFactory`](../../src/tests/factories/BaseFactory.ts):

- **`build(attributes?, options?)`** — one instance; pass **`Partial<Type>`** overrides for fields the test cares about.
- **`buildList(n, attributes?, options?)`** — array of `n` instances.
- **`buildModel`** — optional when a domain class wraps the built type.

## File and export naming

- **One factory per file**: `Release.factory.ts` → **`releaseFactory`** (camelCase singleton).
- **Options type** in the same file: `ReleaseFactoryOptions`, or `Record<string, never>` when there are no options.

## `build()` body (canonical shape)

```typescript
build(attributes?: FactoryOverrides<MyType>, _options?: MyFactoryOptions): MyType {
  const instance = {
    id: faker.string.uuid(),
    title: faker.music.songName(),
    // every declared field gets faker (or nested factory.build())
  } satisfies MyType;

  const factoryBuilt = mergeFactoryAttributes(instance, attributes);

  const _allKeysMustBeInTheInstance: KeysMatch<MyType, typeof instance> = undefined;

  return factoryBuilt;
}
```

Use **`FactoryOverrides<T>`** and **`mergeFactoryAttributes`** from [`mergeFactoryAttributes.ts`](../../src/tests/factories/mergeFactoryAttributes.ts) (also the **`BaseFactory.build`** attribute type). Under **`exactOptionalPropertyTypes`**, `Partial<T>` does not allow `field: undefined`. Overrides may pass **`duration: undefined`** (etc.) to **clear** a faker-filled optional field; **`mergeFactoryAttributes`** omits those keys on the result.
### `KeysMatch`

[`src/types/KeysMatch.ts`](../../src/types/KeysMatch.ts) fails the build if the target type gains a field the factory does not set. Use it on **closed** types (e.g. **`DiscogsCollection`**, **`Crate`** from Prisma).

**Skip `KeysMatch`** when the type has an index signature (e.g. **`[key: string]: unknown`** on Discogs API shapes like **`DiscogsRelease`**). Those types still use the same `instance` / `factoryBuilt` structure—just omit the guard line.

### Every field gets Faker data

Required, optional, and nullable fields in the `instance` literal must use **`faker.*`**, **`nullish`**, or nested **`.build()`**—not hard-coded defaults. Preset methods (e.g. **`withDisplayDefaults()`**) may set fixed literals for repeated component-test scenarios; tests that need a specific value still override with **`.build({ field: "literal" })`**.

### Nullable fields

Use **`nullish([value])`** from [`src/utils/factory.helpers.ts`](../../src/utils/factory.helpers.ts) for **`T | null`** fields so random builds exercise both branches:

```typescript
username: nullish([faker.internet.username()]),
master_url: nullish([`https://www.discogs.com/master/${masterId}`]),
```

Tests that need a fixed value pass **`.build({ username: "wadehammes" })`**.

For **optional** fields (`foo?: T`, not `T | null`), prefer **`faker.helpers.maybe(() => value)`** spread through **`definedProps({ ... })`** so absent keys stay omitted under **`exactOptionalPropertyTypes`**—do not use **`nullish`** (that yields **`null`**).
### Nested shapes

Compose existing factories—do not inline duplicate objects:

```typescript
basic_information: basicInformationFactory.build(),
formats: formatFactory.buildList(2),
releases: releaseFactory.buildList(10),
```

### Enum-like unions

Sample arrays cast to the field type (not `as const` alone on the whole tuple when the type is the source of truth):

```typescript
name: faker.helpers.arrayElement(FORMAT_NAMES), // FORMAT_NAMES as const, field typed as string
```

### Overrides in tests

- Override **only** fields the spec queries or asserts on.
- **Repeat literals in the spec**, do not read them back from the factory (see [conventions.md → Testing](conventions.md#testing)).
- Do not use `?? "fallback"` in assertions to paper over nullability.

## Options parameter

Use **`options`** for **build-time knobs** that are not part of the domain type—counts, pagination, etc.:

| Factory | Options | Purpose |
|---------|---------|---------|
| `releaseFactory` | `artistCount`, `labelCount`, `formatCount`, `styleCount` | Passed through to `basicInformationFactory` |
| `basicInformationFactory` | same | Control nested list sizes |
| `collectionFactory` | `releaseCount`, `page`, `totalPages`, `totalItems`, `username` | Pagination and page size |
| `crateFactory` | `userId`, `isDefault` | User scoping / default crate |

## Existing factories

| File | Singleton | Builds |
|------|-----------|--------|
| [`Artist.factory.ts`](../../src/tests/factories/Artist.factory.ts) | `artistFactory` | `DiscogsArtist` |
| [`Label.factory.ts`](../../src/tests/factories/Label.factory.ts) | `labelFactory` | `DiscogsLabel` |
| [`Format.factory.ts`](../../src/tests/factories/Format.factory.ts) | `formatFactory` | `DiscogsFormat` |
| [`BasicInformation.factory.ts`](../../src/tests/factories/BasicInformation.factory.ts) | `basicInformationFactory` | `DiscogsBasicInformation` |
| [`Release.factory.ts`](../../src/tests/factories/Release.factory.ts) | `releaseFactory` | `DiscogsRelease` |
| [`Collection.factory.ts`](../../src/tests/factories/Collection.factory.ts) | `collectionFactory` | `DiscogsCollection` |
| [`Crate.factory.ts`](../../src/tests/factories/Crate.factory.ts) | `crateFactory` | Prisma `Crate` |
| [`CrateLayoutItem.factory.ts`](../../src/tests/factories/CrateLayoutItem.factory.ts) | `crateLayoutItemFactory` | Owner **`CrateLayoutItem[]`** rows (`marker` / `release`) for layout + section DnD lib specs |
| [`CrateWithCount.factory.ts`](../../src/tests/factories/CrateWithCount.factory.ts) | `crateWithCountFactory` | `Crate` + `releaseCount` (UI list shape) |
| [`ReleaseCrateMembershipResponse.factory.ts`](../../src/tests/factories/ReleaseCrateMembershipResponse.factory.ts) | `releaseCrateMembershipResponseFactory` | **`ReleaseCrateMembershipResponse`** (`crateIds`); compose with **`crateMutationSuccessFactory`** for PUT membership in [`crates.spec.ts`](../../src/api/endpoints/crates.spec.ts) |
| [`SelectOption.factory.ts`](../../src/tests/factories/SelectOption.factory.ts) | `selectOptionFactory` | Select dropdown option |
| [`ReleaseNote.factory.ts`](../../src/tests/factories/ReleaseNote.factory.ts) | `releaseNoteFactory` | `ReleaseNote` |
| [`DiscogsCollectionField.factory.ts`](../../src/tests/factories/DiscogsCollectionField.factory.ts) | `discogsCollectionFieldFactory` | `DiscogsCollectionField` |
| [`DiscogsCollectionFieldsResponse.factory.ts`](../../src/tests/factories/DiscogsCollectionFieldsResponse.factory.ts) | `discogsCollectionFieldsResponseFactory` | `DiscogsCollectionFieldsResponse` |
| [`CratesResponse.factory.ts`](../../src/tests/factories/CratesResponse.factory.ts) | `cratesResponseFactory` | `CratesResponse` |
| [`CrateWithReleasesResponse.factory.ts`](../../src/tests/factories/CrateWithReleasesResponse.factory.ts) | `crateWithReleasesResponseFactory` | `CrateWithReleasesResponse` |
| [`CreateCrateResponse.factory.ts`](../../src/tests/factories/CreateCrateResponse.factory.ts) | `createCrateResponseFactory` | `{ crate: Crate }` API payloads |
| [`CrateMutationSuccess.factory.ts`](../../src/tests/factories/CrateMutationSuccess.factory.ts) | `crateMutationSuccessFactory` | Crate mutation success payloads; **`migrateLegacy()`**, **`layoutUpdate()`**, **`sync()`**, **`clearPacked()`** for [`crates.spec.ts`](../../src/api/endpoints/crates.spec.ts) |
| [`PublicCrateFlatApiResponse.factory.ts`](../../src/tests/factories/PublicCrateFlatApiResponse.factory.ts) | `publicCrateFlatApiResponseFactory` | Flat public crate GET wire; **`withPagination()`** for [`fetchPublicCrate` specs](../../src/api/endpoints/crates.spec.ts) |
| [`AuthStatus.factory.ts`](../../src/tests/factories/AuthStatus.factory.ts) | `authStatusFactory` | `AuthStatus` from [`auth.service`](../../src/services/auth.service.ts) |
| [`AuthUrlParams.factory.ts`](../../src/tests/factories/AuthUrlParams.factory.ts) | `authUrlParamsFactory` | `parseAuthUrlParams()` return shape |
| [`VerifiedDiscogsUser.factory.ts`](../../src/tests/factories/VerifiedDiscogsUser.factory.ts) | `verifiedDiscogsUserFactory` | `VerifiedDiscogsUser`, `VerifiedUserResult` |
| [`AuthenticatedDiscogsSession.factory.ts`](../../src/tests/factories/AuthenticatedDiscogsSession.factory.ts) | `authenticatedDiscogsSessionFactory` | Authenticated Discogs session (user + OAuth tokens) |
| [`CollectionValue.factory.ts`](../../src/tests/factories/CollectionValue.factory.ts) | `collectionValueFactory` | Dashboard collection value stats |
| [`DiscogsIdentity.factory.ts`](../../src/tests/factories/DiscogsIdentity.factory.ts) | `discogsIdentityFactory` | Discogs OAuth identity API shape |
| [`DiscogsSearchResponse.factory.ts`](../../src/tests/factories/DiscogsSearchResponse.factory.ts) | `discogsSearchResponseFactory` | `DiscogsSearchResponse` |
| [`AdminUserLookupStats.factory.ts`](../../src/tests/factories/AdminUserLookupStats.factory.ts) | `adminUserLookupStatsFactory` | Admin user lookup DTO |
| [`AdminStatsDailyCountPoint.factory.ts`](../../src/tests/factories/AdminStatsDailyCountPoint.factory.ts) | `adminStatsDailyCountPointFactory` | `AdminStatsDailyCountPoint`; **`tanstackSignupsSeries()`** for daily area chart specs |
| [`AdminStatsGrowthDataPoint.factory.ts`](../../src/tests/factories/AdminStatsGrowthDataPoint.factory.ts) | `adminStatsGrowthDataPointFactory` | `AdminStatsGrowthDataPoint` (admin monthly growth charts) |
| [`AdminStats.factory.ts`](../../src/tests/factories/AdminStats.factory.ts) | `adminStatsFactory` | `AdminStats` dashboard aggregate; **`routeDefaults()`** for [`admin/stats/route.spec.ts`](../../src/app/api/admin/stats/route.spec.ts) |
| [`DistributionData.factory.ts`](../../src/tests/factories/DistributionData.factory.ts) | `distributionDataFactory` | Dashboard bar/pie distribution rows (`label`, `value`, `count`) |
| [`DualSeriesPoint.factory.ts`](../../src/tests/factories/DualSeriesPoint.factory.ts) | `dualSeriesPointFactory` | `DualSeriesPoint` comparative growth; **`tanstackComparativeSeries()`** preset |
| [`GrowthDataPoint.factory.ts`](../../src/tests/factories/GrowthDataPoint.factory.ts) | `growthDataPointFactory` | `GrowthDataPoint`; **`tanstackCollectionGrowthSeries()`** preset |
| [`PieDatum.factory.ts`](../../src/tests/factories/PieDatum.factory.ts) | `pieDatumFactory` | `PieDatum` from [`tanstackCharts`](../../src/utils/tanstackCharts.ts) |
| [`CrateRelease.factory.ts`](../../src/tests/factories/CrateRelease.factory.ts) | `crateReleaseFactory` | ORM / layout crate release rows; **`releaseDataFirstRow()`**, **`invalidReleaseDataFirstRow()`** for **`release_data`** validation in route and server specs |
| [`PlaylistQueryPrisma.factory.ts`](../../src/tests/factories/PlaylistQueryPrisma.factory.ts) | `playlistListRowFactory`, `playlistDetailFindUniqueRowFactory`, … | Explicit **`Models.public_*["column"]`** row types for playlist list/detail Prisma **`select`** shapes — **`forFirstQuery()`**, **`buildPlaylistDetailFirstRow`**; widen with **`ormSelectRow`** in specs ([Prisma / ORM row factories](#prisma--orm-row-factories)) |
| [`UserPreferences.factory.ts`](../../src/tests/factories/UserPreferences.factory.ts) | `userPreferencesFactory`, `persistedFiltersFactory` | `UserPreferences`, `PersistedFiltersState` (uses [`SortValues`](../../src/constants/sortValues.ts)) |
| [`UserContact.factory.ts`](../../src/tests/factories/UserContact.factory.ts) | `userContactFactory` | `UserContact` / PATCH presets for [`userContact.spec.ts`](../../src/api/endpoints/userContact.spec.ts) |
| [`UserTrackRecordBody.factory.ts`](../../src/tests/factories/UserTrackRecordBody.factory.ts) | `userTrackRecordBodyFactory` | `UserTrackRecordBody` (**`play()`**, **`listen()`**) |
| [`UserTrackYoutubeOverrideBody.factory.ts`](../../src/tests/factories/UserTrackYoutubeOverrideBody.factory.ts) | `userTrackYoutubeOverrideBodyFactory` | `UserTrackYoutubeOverrideBody` for [`tracks.spec.ts`](../../src/api/endpoints/tracks.spec.ts) |
| [`UserBugReportNotificationBody.factory.ts`](../../src/tests/factories/UserBugReportNotificationBody.factory.ts) | `userBugReportNotificationBodyFactory` | Bug-report receipt POST body |
| [`PublicContactFormBody.factory.ts`](../../src/tests/factories/PublicContactFormBody.factory.ts) | `publicContactFormBodyFactory` | Public contact form POST body (`general()`, `featureRequest()`) |
| [`CollectionCommandFeedbackBody.factory.ts`](../../src/tests/factories/CollectionCommandFeedbackBody.factory.ts) | `collectionCommandFeedbackBodyFactory` | `CollectionCommandFeedbackBody` filter feedback |
| [`CollectionCommandFeedbackResponse.factory.ts`](../../src/tests/factories/CollectionCommandFeedbackResponse.factory.ts) | `collectionCommandFeedbackResponseFactory` | `{ id }` from **`submitCollectionCommandFeedback`** |
| [`BuildVersionResponse.factory.ts`](../../src/tests/factories/BuildVersionResponse.factory.ts) | `buildVersionResponseFactory` | **`fetchBuildVersion`** JSON |
| [`DonateCheckoutResponse.factory.ts`](../../src/tests/factories/DonateCheckoutResponse.factory.ts) | `donateCheckoutResponseFactory` | Stripe checkout **`url`** |
| [`YoutubeOembedResponse.factory.ts`](../../src/tests/factories/YoutubeOembedResponse.factory.ts) | `youtubeOembedResponseFactory` | Client **`fetchYoutubeOembed`** payload |
| [`DiscogsReleaseJson.factory.ts`](../../src/tests/factories/DiscogsReleaseJson.factory.ts) | `discogsReleaseJsonFactory` | `DiscogsReleaseJson` |
| [`DiscogsTrack.factory.ts`](../../src/tests/factories/DiscogsTrack.factory.ts) | `discogsTrackFactory` | `DiscogsTrack` (release tracklist rows) |
| [`DiscogsVideo.factory.ts`](../../src/tests/factories/DiscogsVideo.factory.ts) | `discogsVideoFactory` | `DiscogsVideo` (release video links) |
| [`PlaylistDetail.factory.ts`](../../src/tests/factories/PlaylistDetail.factory.ts) | `playlistDetailFactory` | Owner **`PlaylistDetail`** |
| [`PlaylistSummary.factory.ts`](../../src/tests/factories/PlaylistSummary.factory.ts) | `playlistSummaryFactory` | **`PlaylistSummary`** list rows |
| [`PlaylistTrackRow.factory.ts`](../../src/tests/factories/PlaylistTrackRow.factory.ts) | `playlistTrackRowFactory` | **`PlaylistTrackRow`** (public + owner track rows) |
| [`PublicPlaylistResponse.factory.ts`](../../src/tests/factories/PublicPlaylistResponse.factory.ts) | `publicPlaylistResponseFactory` | **`PublicPlaylistResponse`** (hydrated public page / query cache) |
| [`PublicPlaylistEngagementResponse.factory.ts`](../../src/tests/factories/PublicPlaylistEngagementResponse.factory.ts) | `publicPlaylistEngagementResponseFactory` | **`PublicPlaylistEngagementResponse`** (view/play POST JSON) |

### Preset methods

Some factories expose **preset methods** for repeated test scenarios (still backed by `.build()`):

| Factory | Presets | Use when |
|---------|---------|----------|
| `releaseFactory` | `withDisplayDefaults()`, `withEmptyNotes()`, `withDateAdded()`, `withStyles()`, `withNamedFormats()`, `withResourceUrl()`, `withTitle()`, `withCoverImage()`, `withThumbOnly()`, `withNotes()`, `withRuntimeNumericInstanceId()` | Component tests assert on known titles, styles, URLs, images, or notes; **`withRuntimeNumericInstanceId`** for milestone specs when **`instance_id`** is numeric at runtime |
| `selectOptionFactory` | `defaultSelectOptions()` | Select PO default option list |
| `crateWithCountFactory` | `defaultTestCrate()`, `fromCrate()`, `defaultCrateSelectorCrates()` | Crate list UI shapes and CrateSelector PO defaults |
| `crateFactory` | `defaultTestCrate()`, `named()` | Default authenticated-user crate and named create flows |
| `crateLayoutItemFactory` | `marker()`, `release()`, `list()` | **`CrateLayoutItem[]`** fixtures in [`crate-layout.spec.ts`](../../src/lib/crate-layout.spec.ts), [`crate-section-layout.spec.ts`](../../src/lib/crate-section-layout.spec.ts), [`crate-layout.edge-cases.spec.ts`](../../src/lib/crate-layout.edge-cases.spec.ts), [`crate-layout.server.spec.ts`](../../src/lib/crate-layout.server.spec.ts) (group-delete → PUT pipeline), and [`CrateLayoutList.spec.tsx`](../../src/components/Crates/CrateLayoutList.spec.tsx) (section delete + layout DnD) |
| `cratesResponseFactory` | `empty()`, `withCrates()`, `withCrate()` | `fetchCrates` API response |
| `crateWithReleasesResponseFactory` | `empty()`, `withReleases()` | `fetchCrate` API response |
| `userTrackStatsResponseFactory` | `build()` | **`fetchTrackStats`** / **`GET /api/tracks/stats`** mocks (empty **`stats`** by default) |
| `userContactFactory` | `defaults()`, `verifiedEmail()`, `pendingEmailChange()`, `emailPatch()` | User contact GET/PATCH MSW specs |
| `userTrackRecordBodyFactory` | `play()`, `listen()` | **`recordTrackEvent`** POST bodies |
| `userTrackYoutubeOverrideBodyFactory` | `build()`, `cleared()` | **`saveTrackYoutubeOverride`** |
| `collectionCommandFeedbackBodyFactory` | `filterPreviewWrong()` | **`submitCollectionCommandFeedback`** |
| `youtubeOembedResponseFactory` | `rickRoll()` | Stable oEmbed title/author in endpoint specs |
| [`setupDefaultTrackStatsApiMock`](../../src/tests/mocks/setupDefaultTrackStatsApiMock.ts) | (helper, not a factory) | Stubs **`api.fetchTrackStats`** with empty **`stats`** for **`useTrackStatsQuery`** |
| [`setupFetchDiscogsReleaseMock`](../../src/tests/mocks/setupFetchDiscogsReleaseMock.ts) | (helper, not a factory) | Release-detail **`discogsRelease`** / batch mocks; also calls **`setupDefaultTrackStatsApiMock`** |
| [`setupDefaultCrateApiMocks`](../../src/tests/mocks/setupDefaultCrateApiMocks.ts) | (helper, not a factory) | PO / hook tests that mock **`src/api/urls`** and mount authenticated **`TestProviders`** without custom crate data—uses **`defaultTestCrate()`** presets above (includes track stats) |
| [`setupMswInJest`](../../src/tests/msw/setupMswInJest.ts) | (helper, not a factory) | MSW Jest lifecycle (registered globally via [`.jest/setupMswForApiSpecs.ts`](../../.jest/setupMswForApiSpecs.ts) for **`src/api/endpoints/*.spec.ts`**) |
| [`buildDefaultCrateApiFixtures`](../../src/tests/fixtures/defaultCrateApiFixtures.ts) | `build()` | Shared default crate list/detail/membership fixtures for MSW handlers and [`setupDefaultCrateApiMocks`](../../src/tests/mocks/setupDefaultCrateApiMocks.ts) |
| [`mutationSuccessFactory`](../../src/tests/factories/MutationSuccess.factory.ts) | `build()` | `{ success: true }` auth action responses (logout / clear-data MSW) |
| [`mswFetchTestHelpers`](../../src/tests/msw/mswFetchTestHelpers.ts) | **`jsonRoundTrip`**, **`mockFetchOnce`**, **`mockFetchJsonOnce`**, **`mockFetchErrorOnce`**, **`mockFetchEmptyOnce`**, **`mockFetchNetworkErrorOnce`**, **`expectLastFetchCalledWith`** | Per-test MSW stubs and fetch URL/body assertions; use **`jsonRoundTrip`** when comparing factory **`Date`** fields after **`response.json()`**; under **`jest-fixed-jsdom`**, **`expectLastFetchCalledWith`** treats Node **`fetch`** **`same-origin`** / **`default`** as **`include`** / **`no-store`** on captured **`Request`**s |
| [`createDefaultCrateApiHandlers`](../../src/tests/msw/handlers/crates.ts) / [`createDefaultAuthHandlers`](../../src/tests/msw/handlers/auth.ts) / [`createDefaultCollectionApiHandlers`](../../src/tests/msw/handlers/collection.ts) / [`createDefaultUserApiHandlers`](../../src/tests/msw/handlers/user.ts) / [`createDefaultDashboardApiHandlers`](../../src/tests/msw/handlers/dashboard.ts) | MSW handler presets | Composed by [`createAuthenticatedE2eHandlers`](../../src/tests/msw/createAuthenticatedE2eHandlers.ts) with [`buildE2eCollectionReleases`](../../src/tests/msw/e2eCollectionData.ts) for Playwright (**`e2e/fixtures/msw.fixture.ts`**); crate handlers mirror those releases on **`crate-1`** |
| `createCrateResponseFactory` | `forCrate()`, `named()` | `createCrate` / `updateCrate` API response |
| `crateMutationSuccessFactory` | `build()`, `sync()`, `clearPacked()` | Add/remove crate, sync, and clear-packed success payloads |
| `userPreferencesFactory` | `defaults()`, `asApiResponse()`, `defaultsApiResponse()` | Account prefs mocks and `{ preferences }` API wrappers |
| `authStatusFactory` | `authenticated()`, `unauthenticated()` | Auth check / session mocks |
| `authUrlParamsFactory` | `empty()`, `authSuccess()`, `authError(code)` | OAuth URL param mocks |
| `verifiedDiscogsUserFactory` | `defaults()`, `asVerifiedResult()` | Verified user route / auth-request mocks |
| `authenticatedDiscogsSessionFactory` | `forUser()` | Collection routes with OAuth tokens |
| `collectionValueFactory` | `dashboardDefaults()` | Dashboard collection value mocks |
| `mostCratedReleaseFactory` | `fromRelease()` | **`MostCratedRelease`** rows for dashboard / MSW most-crated mocks |
| `topUserTrackFactory` | `fromRelease()` | **`TopUserTrack`** playback leaderboard rows |
| `topUserTracksResponseFactory` | `empty()`, `build()` | **`GET /api/dashboard/top-tracks`** payload shape |
| [`buildE2eCollectionReleases`](../../src/tests/msw/e2eCollectionData.ts) | (E2E builder) | Three-release authenticated Playwright session; titles/counts from [`e2eSession.constants.ts`](../../src/tests/msw/e2eSession.constants.ts); pinned formats Vinyl/CD/Cassette and years 2020/2020/2019 |
| [`buildE2eDashboardMostCrated`](../../src/tests/msw/e2eDashboardData.ts) / [`buildE2eDashboardTopTracks`](../../src/tests/msw/e2eDashboardData.ts) | (E2E builders) | Playwright dashboard MSW; composes dashboard factories with stable E2E track titles |
| [`buildE2eReleaseDetailByDiscogsId`](../../src/tests/msw/e2eReleaseDetailData.ts) / [`e2eTrackRowTitle`](../../src/tests/msw/e2eReleaseDetailData.ts) / [`e2eTrackPlayButtonLabel`](../../src/tests/msw/e2eReleaseDetailData.ts) | (E2E builders + labels) | MSW release detail tracklists — each collection album has positions **`A`** and **`B`** with distinct mock uploads by default; **`buildE2eReleaseDetailWithYoutubeVideoId`** keeps both tracks, stubs track A to the requested upload, and keeps track B on a distinct playable upload. Playwright names: **`e2eTrackRowTitle`** / **`e2eTrackPlayButtonLabel`** for track A; **`e2eTrackRowTitleB`** / **`e2eTrackPlayButtonLabelB`** for track B. Production public `/release/[id]` SSR uses static fixtures in [`public-share-e2e-release-detail.ts`](../../src/lib/public-share-e2e-release-detail.ts), not these MSW builders |
| `discogsIdentityFactory` | `forUser()` | Discogs identity API mocks |
| `discogsSearchResponseFactory` | `empty()` | Search route empty results |
| `adminUserLookupStatsFactory` | `forUsername()` | Admin user lookup route spec |
| `persistedFiltersFactory` | `empty()` | Default filter state in preferences tests |
| `discogsReleaseJsonFactory` | `forReleaseId()`, `withTracklistAndVideos()` | `api.discogsRelease` URI payload; detail shape with factory-built tracks/videos |
| `discogsTrackFactory` | `untitled()` | Tracklist rows; **`Untitled`** + **`type_: "track"`** for generic-title playback matching |
| `discogsVideoFactory` | `youtube()`, `nonYoutube()` | Embeddable YouTube links vs Discogs (non-YouTube) URIs |
| `discogsCollectionFieldFactory` | `notesField()` | Notes field for release-notes editor tests |
| `discogsCollectionFieldsResponseFactory` | `forReleaseNotes()` | Collection fields API for notes editor |
| `collectionFactory` | `empty()`, `forReleasesPage()` | Empty collection pages; MSW **`/api/collection`** pagination aligned with client helpers |
| `releaseFactory` | `forNotesEditor()` | ReleaseNotes PO default release |
| `playlistTrackRowFactory` | `opening()` | Stable **`PlaylistTrackRow`** for public/owner playlist specs |
| `publicPlaylistResponseFactory` | `build({ … })` only (omit optional SSR keys) | Public GET payload in [`playlists.spec.ts`](../../src/api/endpoints/playlists.spec.ts) (**`fetchPublicPlaylist`**) and SSR hydration — omit optional **`viewerIsOwner`** per [`publicPlaylistViewerAccess.spec.ts`](../../src/utils/publicPlaylistViewerAccess.spec.ts) |
| `publicPlaylistEngagementResponseFactory` | `build()` | View/play POST JSON in [`playlists.spec.ts`](../../src/api/endpoints/playlists.spec.ts) (**`recordPublicPlaylistView`**) — **`{ ok: true, shareStats: { … } }`**, not legacy top-level **`publicViewCount`** / **`publicPlayCount`** fields |

## Prisma / ORM row factories

Use this when server or route specs mock **`orm.*`**, **`prisma.*`**, or partial **`$transaction`** clients with **`select`**-shaped return rows.

1. **Row types** — Declare explicit interfaces (or **`type`** aliases) with fields typed as **`Models.public_<Table>["column"]`** from [`contract.d.ts`](../../src/prisma/contract.d.ts) (camelCase ORM names). For **new** factories, **do not** define row types with **`Pick`** / **`Omit`** on full model types—name the row and list columns explicitly so specs stay readable when **`select`** changes.
2. **Build** — Factories / presets (**`forFirstQuery()`**, **`releaseDataFirstRow()`**, **`routeDefaults()`**) return those rows via **`build()`** or dedicated methods; use **`definedProps`** when optional relation keys should be omitted.
3. **Specs** — Pass factory output through **[`ormSelectRow<T>(row)`](../../src/tests/helpers/ormSelectRow.ts)** where **`T`** is the mocked delegate’s return type (**`Awaited<ReturnType<typeof mockFindFirst>>`**). Keep **`as unknown as`** out of spec files—the helper centralizes widening.
4. **Runtime quirks** — When production accepts a shape that disagrees with the Discogs type (e.g. numeric **`instance_id`** in milestones), add a **factory preset** with a single documented cast inside the factory (**`releaseFactory.withRuntimeNumericInstanceId()`**), not per-test casts.

Admin/dashboard aggregates: **`adminStatsFactory.routeDefaults()`**, not partial inline objects forced with casts.

## Client API endpoints (`src/api/endpoints`)

**Non-negotiable:** Every colocated MSW spec **`src/api/endpoints/*.spec.ts`** (except **`http.spec.ts`**) must **`import`** from **`src/tests/factories/`** for mocked request/response JSON. New wire shapes → new or extended factory in the same PR. CI: [`endpoint-factory-check.sh`](../../scripts/endpoint-factory-check.sh) (part of **`pnpm handbook:check`**).

| Module | Spec | Primary factories |
|--------|------|-------------------|
| `auth.ts` | `auth.spec.ts` | `authStatusFactory`, `mutationSuccessFactory` |
| `buildVersion.ts` | `buildVersion.spec.ts` | `buildVersionResponseFactory` |
| `collection.ts` | `collection.spec.ts`, `collection.rating.spec.ts` | `collectionFactory`, `collectionReleaseRatingResponseFactory`, … |
| `collectionCommand.ts` | `collectionCommand.spec.ts` | `interpretCollectionCommandResponseFactory` |
| `collectionCommandFeedback.ts` | `collectionCommandFeedback.spec.ts` | `collectionCommandFeedbackBodyFactory`, `collectionCommandFeedbackResponseFactory` |
| `crates.ts` | `crates.spec.ts` | `fetchCratesWireResponseFactory`, `releaseCrateMembershipPutResponseFactory`, `createCrateResponseFactory`, … |
| `dashboard.ts` | `dashboard.spec.ts` | `adminStatsFactory`, `mostCratedReleasesApiResponseFactory`, `topUserTracksResponseFactory`, … |
| `donate.ts` | `donate.spec.ts` | `donateCheckoutBodyFactory`, `donateCheckoutResponseFactory` |
| `playlists.ts` | `playlists.spec.ts` | `playlistsListApiResponseFactory`, `playlistSummaryApiResponseFactory`, `publicPlaylistResponseFactory`, … |
| `release.ts` | `release.spec.ts` | `discogsReleaseJsonFactory`, `discogsReleaseBatchResponseFactory`, `discogsSearchResponseFactory` |
| `tracks.ts` | `tracks.spec.ts` | `userTrackRecordBodyFactory`, `apiOkResponseFactory`, `userTrackStatsResponseFactory` |
| `userBugReport.ts` | `userBugReport.spec.ts` | `userBugReportNotificationBodyFactory`, `apiOkResponseFactory` |
| `publicContact.ts` | `publicContact.spec.ts` | `publicContactFormBodyFactory` |
| `userContact.ts` | `userContact.spec.ts` | `userContactFactory` |
| `userPreferences.ts` | `userPreferences.spec.ts` | `userPreferencesFactory` |
| `userSupportToast.ts` | `userSupportToast.spec.ts` | `mutationSuccessFactory` |
| `youtube.ts` | `youtube.spec.ts` | `youtubeOembedResponseFactory` |

Shared **`apiOkResponseFactory`** covers **`{ ok: true }`** track/bug-report responses. **`emptyJsonResponseFactory`** covers void-success **`{}`** playlist deletes/reorders.

## Adding a new factory

1. Create **`src/tests/factories/<Name>.factory.ts`** extending **`BaseFactory`**.
2. Import **`faker`**, target type from **`src/types/`**, nested factories from **`src/tests/factories/`**.
3. Fill every field with **`faker.*`** or nested **`.build()`**; use **`nullish`** for nullable fields.
4. Add **`KeysMatch`** when the type has no index signature.
5. Export a **singleton** (`export const myTypeFactory = new MyTypeFactory()`).
6. Document the new row in the table above.

## What not to do

- Do not colocate factories under **`src/components/`**.
- Do not use **Rosie** or hand-maintained JSON fixtures when a factory would stay in sync with types.
- Do not share assertion strings via exported constants between PO and spec—duplicate literals intentionally.
- Do not hand-write inline mock objects for typed domain/API data when a factory or preset already exists (or should exist)—see [Always use factories](#always-use-factories).
- Do not add **`Pick` / `Omit`** row types on **new** Prisma **`select`** factories—use explicit **`Models.*["field"]`** rows ([Prisma / ORM row factories](#prisma--orm-row-factories)).
- Do not use **`as unknown as`** in **`*.spec.ts`** for ORM rows—use **`ormSelectRow`** (or a factory preset that owns the one allowed cast).
