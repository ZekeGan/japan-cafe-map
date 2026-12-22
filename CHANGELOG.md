# Changelog

## 0.2.0 — 2026-12-23

Full rewrite on Next.js with the same features and the same database. Not deployed yet.

### Changed

- Pages are prerendered and no longer wait for the database; the map stays usable during a database outage.
- Search results come straight from Google and are no longer written to the database. Cafes are stored only when first favorited or reported.
- Cafe URLs use the Google place ID (`/map/<placeId>`); old URLs redirect.
- Tied votes now go to the newer report instead of "no".
- Filters show how many cafes have no data yet.
- Functions are configured to run in Tokyo (`vercel.json`), next to the database.
- Replace Prisma with the MongoDB driver, and shadcn/Radix/vaul/sonner with native `<dialog>` and `popover`. Runtime dependencies: 27 → 8. Map page JavaScript: 284 → 134 KB (brotli).

### Fixed

- "No booking" and "one drink" filters were inverted.
- A wrong password was reported as a system error.
- The same email could be registered twice with different letter case.
- Searching after a short move or a zoom silently did nothing.
- Rapid clicks could create duplicate favorites (M04).
- Simultaneous reports for one cafe could produce a wrong summary.
- Unauthenticated requests could insert arbitrary cafes.
- Malformed cafe URLs returned 500 instead of 404; a database outage looked like a logout.
- Reset-password fields showed the password; validation messages were Chinese only.
- Long email addresses overflowed the profile page on phones.
- Moving the map while a search was still running hid the search button for the new area.
- A crashed page now shows an explanation and a retry button.
- Reset links are now stored hashed and can be used only once.

### Google cost protection

- `pnpm dev` now uses a fake map and never calls Google; use `pnpm dev:google` for the real one.
- Repeating a search in nearly the same spot reuses the previous result.
- Each browser is limited to 60 searches and 120 place lookups per day.
- Favorites on the map request only coordinates (cheaper SKU).

### Security

- Update Next.js 16.1.4 → 16.5.3 and zod to 4.6.7 to pick up published security fixes.

### Tooling and documentation

- Add 41 browser tests with Playwright (`pnpm test:e2e`) against a fake Google Maps and a local database.
- CI runs every suite in parallel and reports a single `ci-passed` check; add Dependabot.
- Split AI instructions into a short entry file and path-scoped rules loaded on demand.
- Add database integration tests (`pnpm test:db`), a page size budget (`pnpm size`), and run both in CI.
- Add documentation index, specification, data model, and decision records.

### Upgrade notes

- No data migration or index change. `Cafe` gains an optional `lastReportId`.
- Rolling back to 0.1.x needs care: cafes created by 0.2.0 have no name or address, which 0.1.x requires. See `docs/maintenance.md`.

## 0.1.11 — 2026-11-01

### Documentation

- Rewrite the Traditional Chinese README in more natural wording.

## 0.1.10 — 2026-11-01

### Documentation

- Rewrite README (English default) and add Traditional Chinese (`README.zh-TW.md`) and Japanese (`README.ja.md`) versions with a language switcher, scripts table, and updated feature list.

## 0.1.9 — 2026-11-01

### Refactor

- Split `shopInfo.tsx` (892 lines) into container + `shop/{shopDetail,shopForm,shopParts}.tsx`, and move map hooks to `mapHooks.ts`. No behavior change; UI tests now load the new modules directly.

## 0.1.8 — 2026-11-01

### Tooling

- Add GitHub Actions workflow running `pnpm check` (lint, typecheck, tests); it has not run yet because nothing has been pushed.

## 0.1.7 — 2026-11-01

### Fixed

- `POST /api/cafe/query` now returns 400 for entries that are not objects with a string `id` instead of failing with 500.

### Tests

- Add cafe query validation/upsert tests and a `todo` test documenting the M04 concurrent-favorite duplicate (needs a unique constraint).

## 0.1.6 — 2026-11-01

### Tooling

- Install prettier locally; replace the project-wide `pnpm prettier` with file-scoped `format` / `format:check`.
- Declare `packageManager` (pnpm 10.33.3) and `engines.node` (>=20.9.0).
- Remove 48 unused-import lint warnings introduced by the test split.

## 0.1.5 — 2026-11-01

### Tooling

- Add project AI tool settings denying reads of lockfile, build output, images, and archived docs to save AI context; tell agents to read docs by section.

## 0.1.4 — 2026-11-01

### Tests

- Split `maintenance.test.mjs` into `api`, `auth`, `infra`, and `ui` test files with shared `helpers.mjs`; no behavior change (21 tests).

## 0.1.3 — 2026-11-01

### Documentation

- Archive the one-off test record and historical plan under `docs/archive/`; condense project-status to open issues only.


## 0.1.2 — 2026-11-01

### Changed

- Add `typecheck`, `test`, and `check` scripts; update maintenance docs to use them.

## 0.1.1 — 2026-10-30

### Fixed

- Verify session identity in favorite and report APIs; validate report input and reject duplicate reports with HTTP 409.
- Enforce password rules in the reset API and return cafe IDs needed to recognize existing reports.
- Correct time-limit labels, icons, and the no-time-limit map filter.
- Render pages dynamically so a database outage during build cannot bake the unavailable screen into the site; remove nested document markup from the fallback.
- Handle Resend provider errors instead of reporting successful delivery.
- Protect the actual favorite route and reject invalid or expired page sessions.
- Retain failed report input, show translated errors, refresh cafe/member data on success, and prevent repeated submission while pending.

### Documentation and verification

- Add project navigation, architecture, maintenance instructions, issue tracking, and test evidence.
- Correct README setup requirements, environment variables, data flow, and verification commands.
- Add 21 focused regression tests without additional dependencies.
- Verify database-offline builds, recovery using the same build, protected routes, and an explicitly authorized delivery test.

No dependency upgrades or database schema changes are included. The default Resend sender still requires a verified domain to email general visitors. Full refactoring, performance architecture changes, and comprehensive test/CI coverage remain deferred.
