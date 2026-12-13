# Hand-off: remaining work on `feat/admin-settings-auth-seo`

Written at the end of an interrupted session so a scheduled run can finish the job.
Delete this file in the final commit once everything below is done.

## Already done and committed on this branch (do not redo)

1. `netlify.toml` (builds `npm run build:all`, publishes `exports/`); `exports/` and
   `node_modules/` untracked and ignored.
2. All shop details editable by the admin: `content/shop-settings.json`,
   `services/shopSettings.js`, `services/shopBinding.js`, `services/admin/settingsStore.js`,
   `vite-plugins/shop-settings.js` (`{{shop.*}}` tokens in every page), Admin → Settings form.
3. Server (`server/`): admin login + signed tokens + lockout (`src/auth.js`), all writes
   protected, `GET/PUT /api/settings`, `POST/GET /api/uploads`. 29 server tests.
4. Admin panel uses the API in backend mode (login, token on writes, photo upload,
   live product lists). Page titles/meta use the shop name.
5. Inter + Space Grotesk self-hosted.

Verified earlier in a real browser (backend mode): API login, wrong password rejected,
settings saved from the admin form showed up for a signed-out visitor, PIN delivery list
respected, photo upload rendered on the storefront.

## Still to do

1. **Sitemap** — a Vite plugin (e.g. `vite-plugins/sitemap.js`, registered in
   `vite.config.js`) that writes `sitemap.xml` into the build output: every storefront
   page in `pages/*.html` (skip `404`, `search-results`, `account`, `checkout`,
   `order-confirmation`, `wishlist`, anything under `admin/`) plus one
   `laptop-detail.html?slug=…` / `accessory-detail.html?slug=…` URL per
   `product-data/*.json`. Absolute URLs come from `shop.siteUrl` in
   `content/shop-settings.json`; if it is empty, skip and print a warning. Add a
   `Sitemap:` line to `public/robots.txt` (the plugin may generate robots.txt instead).
   XML-escape the `&` in URLs. Add a unit test for the generator.
2. **Product structured data** — in `services/catalog.js` `initDetailPage()` (after
   `document.title = …`), replace the placeholder `<script type="application/ld+json">`
   in `pages/laptop-detail.html` / `pages/accessory-detail.html` with a JSON-LD
   `Product` generated from the loaded product: name, image (absolute URL), description,
   brand, sku = slug, `offers` {price, `priceCurrency: "INR"`, availability from stock,
   `itemCondition` RefurbishedCondition for laptops, url}. **No `aggregateRating`** —
   the existing one is invented. Use `JSON.stringify` and escape `<` as `<`.
   Remove the hard-coded HP example from both HTML files. Add a test for the builder.
3. **Lighthouse pass** — `npx lighthouse` (or the chrome-devtools tooling) against the
   built site (`npm run build:all`, `npx vite preview`) for `/`, `/laptops.html`,
   `/laptop-detail.html?slug=dell-latitude-5320`; fix real issues in
   performance/accessibility/SEO/best-practices at mobile settings. Do not game scores.
4. **Final checks** — `npm test`, `cd server && npm test`, `npx eslint .`, `npm run build:all`
   all green; no `{{shop.` tokens left in `exports/*.html`.
5. **Open a pull request** against `main` titled for the whole branch (summary of items
   above + the "done" list), mention in the body: set `ADMIN_PASSWORD`/`SESSION_SECRET`
   on the server host; the static-mode admin password gate is client-side only and the
   default password is public in the repo, so go live with the backend or protect `/admin`.
   **Do not merge it** — the owner reviews first.

## Notes
- Windows owner; CRLF warnings from git are harmless.
- Do not commit `.env*`, `exports/`, `node_modules/`.
- Netlify currently publishes from `main` only; `netlify.toml` in this branch fixes the
  previously failing builds (the old dashboard settings published a non-existent `dist`).
