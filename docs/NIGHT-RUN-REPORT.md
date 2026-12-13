# Night run report — `feat/admin-settings-auth-seo` (2026-12-13)

Scheduled run that finished the items in the (now deleted) hand-off note.

## Blocked: the commits could not be pushed

`git push origin feat/admin-settings-auth-seo` was refused with HTTP 403:
the Claude GitHub App is not installed on / linked to
`siddhartharude2006-creator/template-for-ecommerce-website`, so the git proxy
rejects pushes. The commits below exist only in the cloud session's checkout
(plus `night-run.bundle` in its working directory) until they are pushed.
Fixing access: install the Claude GitHub App on the repository
(https://github.com/apps/claude/installations/select_target) or reconnect
GitHub in claude.ai settings, then push the branch from the session.

**The pull request was not opened either**: `POST /repos/…/pulls` returned
HTTP 403 "Resource not accessible by integration". The full PR description
(summary, Lighthouse before/after, "Before you go live") is ready in
`night-run-pr-body.md` in the session's working directory; open the PR
against `main` with it once the branch is pushed. Do not merge before review.

## Done (one commit each)

1. **Sitemap** — `vite-plugins/sitemap.js` (registered in `vite.config.js`)
   writes `exports/sitemap.xml`: 12 storefront pages + one
   `laptop-detail.html?slug=…` / `accessory-detail.html?slug=…` URL per
   laptop/accessory (25), absolute from `shop.siteUrl`; skipped with a warning
   if `siteUrl` is empty. Also appends `Sitemap: <siteUrl>/sitemap.xml` to the
   built `robots.txt`. Excluded: 404, search-results, account, checkout,
   order-confirmation, wishlist, admin pages, **and the bare detail templates**
   (without `?slug=` they only show a default product — duplicate content).
   Services are skipped (they have no detail page). Tests:
   `tests/shared/sitemap.test.js`.
2. **Product JSON-LD** — `services/productSchema.js` builds a schema.org
   `Product` from the loaded product (name, absolute image, description, brand,
   sku = slug, INR offer with availability from stock, `RefurbishedCondition`
   for laptops / `NewCondition` for new accessories, page URL). **No
   `aggregateRating`.** `<` is escaped. The hard-coded HP/backpack examples are
   removed; the meta description is set from the product too. Tests:
   `tests/storefront/product-schema.test.js`.
   Note: no real product photos exist yet (every product falls back to the
   inlined placeholder SVG), so `image` is omitted until photos/uploads exist —
   emitting the placeholder would misrepresent the product.
3. **Lighthouse** (v12.2.1, mobile, simulated throttling, `vite preview` of
   `npm run build:all`). Scores are Performance / Accessibility / Best
   practices / SEO:

   | Page | Before | After | CLS before → after |
   |---|---|---|---|
   | `/` | 85 / 100 / 100 / 100 | 98 / 100 / 100 / 100 | 0.228 → 0 |
   | `/laptops.html` | 97 / 98 / 100 / 100 | 98 / 100 / 100 / 100 | 0 → 0 |
   | `/laptop-detail.html?slug=dell-latitude-5320` | 79 / 100 / 100 / 100 | 99 / 100 / 100 / 100 | 0.462 → 0.013 |

   Fixes: the header was injected by JS after first paint and pushed the page
   down 110–235 px — it is now prerendered at build time
   (`vite-plugins/prerender-header.js`) and re-rendered with live config at
   start-up (backend mode still works); template values are now HTML-escaped.
   Heading order: listing pages jumped h1 → h3, and about/FAQ/services/policy/
   contact pages had no h1 — page titles promoted to h1 (same look),
   visually-hidden h2 above product grids. Not changed: `dom-size` (831–1018
   elements) is informational and would need a header/footer redesign.
4. **Final checks** — `npm test` 27/27, `server` tests 29/29, `npx eslint .`
   clean (fixed the 2 pre-existing warnings via `ignoreRestSiblings`),
   `npm run build:all` OK, no `{{shop.` tokens in `exports/*.html`, sitemap is
   well-formed XML.

## Before you go live
- Set `ADMIN_PASSWORD` and `SESSION_SECRET` on the server host — the server
  refuses to start without them.
- The static-mode admin password gate is client-side only and its default
  password is public in the repo: either deploy the backend or protect
  `/admin` (e.g. Netlify password protection / basic auth).
