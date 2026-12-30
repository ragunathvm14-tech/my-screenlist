# My Screenlist 3.0 — updated build

A mobile-first static movie and TV-series tracker for GitHub Pages. This project uses plain HTML, CSS and JavaScript; there is no build step.

## Upload to your existing GitHub repository (Android)
1. Export a JSON backup from the current website before replacing files.
2. Download a backup of your GitHub repository.
3. Extract this ZIP on your phone.
4. Open `ragunathvm14-tech/my-screenlist` on GitHub in Chrome (Desktop site).
5. Upload/replace the files in the repository root and commit.
6. In Settings → Pages, use Deploy from a branch, `main`, `/ (root)`.
7. Open `https://ragunathvm14-tech.github.io/my-screenlist/` after deployment finishes.

Do not upload API credentials or private keys to GitHub.

## Setup

### TMDB
Create a TMDB account, request an API v3 key, then enter it in the app's Settings. The key is stored in this browser's local storage. TMDB data and posters need an internet connection. This product uses the TMDB API but is not endorsed or certified by TMDB.

### Optional Supabase cloud sync
1. Create a Supabase project.
2. Run `schema.sql` in the SQL Editor.
3. Configure email confirmation and SMTP as required by your Supabase project.
4. Enter the project URL and public anon key in Settings. Never use or publish the `service_role` key.
5. Create/verify an account, log in, then use Upload library or Download and merge.

Supabase free-plan quotas and email delivery limits can change. Cloud sync is manual, not automatic. Password reset/change uses Supabase Auth and requires a correctly configured project and email flow.

## Included in this build
- Separate movie and TV-series exploration and personal libraries.
- TMDB title search, actor/director person search, genre/language/year/sort filters, franchise lookup and franchise bulk-add.
- Title details, cast/creator/director, similar titles, TMDB audience vote data, regional watch-provider information and official TMDB watch-options link.
- Personal status, favourites, rating, watch date, notes, season/episode fields and per-season episode completion checklist (episode data is fetched from TMDB).
- Profiles with separate libraries, preferred language, country/region, state, date-of-birth field and local PIN screen lock.
- Custom collections, rename/delete, and bulk removal from an opened collection.
- JSON export and merge import; existing title entries are retained during merge.
- Optional Supabase account and manual cloud sync.
- Responsive dark styling, PWA manifest, app icon and cached offline app shell.

## Important limitations — not yet implemented or not verified
- Date of birth is stored in profile settings, but a complete age-rating/parental filter is not implemented. TMDB adult results are excluded from Explore by default for everyone.
- Separate hidden/18+ collections with their own password/PIN are not implemented. A profile PIN is only a local screen lock; it is not encryption or strong account security.
- Full website translation is not implemented. The Tamil setting currently changes only the bottom navigation labels; most interface text remains English.
- Country/state and preferred-language preferences are saved, but verified dubbed-audio and subtitle availability is not supplied. TMDB's spoken-language metadata is not proof that a particular dub/subtitle track is available on a streaming service.
- Critic scores and verified critic/audience aggregation are not implemented. The displayed score is TMDB audience voting only.
- Horror labels/reviews such as “terrifying”, “underrated” or “poorly rated but worth watching” are not generated from a verified public-review analysis. The current app has basic TMDB genre discovery only.
- OTT provider information depends on TMDB/JustWatch data and the selected country. It can be incomplete or delayed; no subscription ownership or installed-app detection is performed.
- YouTube buttons open search results; they do not automatically select a verified review video or test whether a video remains available.
- Collection cover images, advanced multi-select management across the whole library, full actor/director/OTT-specific discovery pages, per-episode air-date reminders, and automatic recommendations by all requested criteria are not implemented.
- Offline support caches the app shell only. Search, posters, TMDB details and cloud sync still require internet.
- No email OTP service is built into the static website itself; Supabase handles authentication and email delivery.

## Data and privacy
- Personal library data is stored in this browser's local storage unless manually backed up or synced.
- Clearing browser storage can remove local data. Export JSON backups regularly.
- Profile PINs are convenience locks only. Do not store sensitive information in notes.
- Supabase RLS in `schema.sql` restricts each authenticated account to its own row. Review the policy before production use.

## Validation report for this ZIP
- JavaScript syntax check: passed (`node --check app.js`).
- ZIP integrity: checked after packaging.
- Browser interaction, live TMDB requests, Supabase authentication/cloud sync, GitHub Pages deployment and Android installation: not tested in this environment. Configure your own keys and test before relying on it.

## Search-first update
Home shows search, type buttons and a filter sheet. Each profile has separate movie and series languages (tick order sets priority for new ticks). Age filtering and dubbed/subtitle filters are not implemented. Not tested in a browser.


## Interface refresh (December 2026)

This update keeps the existing plain HTML/CSS/JavaScript application and its `msl3` local-storage data model. It does not replace the application with a demo. The Explore screen now has a clearer search-first hierarchy, more deliberate mobile spacing, a filter-sheet entry point, and a helpful TMDB setup card instead of an unstyled missing-key error. Settings are grouped into expandable sections for profiles, discovery preferences, TMDB, backup/restore, and optional Supabase sync. The visual system has been refreshed with accessible focus states, responsive poster grids, reduced-motion support, and Android safe-area spacing.

### Updating without losing your library

1. Open the current published site on the same device and export a JSON backup from Settings.
2. Replace the repository-root files with the contents of this ZIP and commit the changes. Keep the same repository and GitHub Pages source branch/folder.
3. Reopen the published site and hard-refresh it if the old interface remains cached. The service-worker cache version has been incremented to force the updated app shell to load.
4. If the browser's local storage is intact, existing `msl3` profiles and libraries are read by the updated app. Import your JSON backup only if you need to restore data; choose merge to preserve existing entries.

### Validation performed for this refresh

- ZIP archive integrity: passed.
- `node --check app.js`: passed.
- `node --check sw.js`: passed.
- HTML parser validation: passed.
- Live TMDB and Supabase requests, real Android device layout, GitHub Pages deployment, and authenticated cloud sync were not tested. A TMDB API key and a correctly configured Supabase project are still required for those services.

The refresh does not claim to implement features that require unavailable verified data. In particular, dubbed-audio/subtitle availability, full DOB-based parental filtering, private encrypted local profiles, verified YouTube review selection, and critic-review analysis remain limitations described above.
