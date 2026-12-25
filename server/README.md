# Laptop Shop API (MongoDB backend)

An optional Express + MongoDB backend for the storefront/admin panel in the
parent project. **The site works exactly as it does today without this** —
it only takes effect once you deploy it and point the frontend at it (see
"Switching the site over" below). Until then, the admin panel keeps saving
products locally/as downloaded files, and the storefront keeps reading
`product-data/*.json`, unchanged.

## What this gives you

Today, adding a product means: fill in the admin form → a JSON file is
saved locally or downloaded → you (the developer) copy it into
`product-data/` → rebuild → redeploy. With this backend running and
configured, the same admin form instead writes straight into MongoDB, and
the change is live immediately — no rebuild, no redeploy, no developer in
the loop.

## Setup

```bash
cd server
npm install
cp .env.example .env
# edit .env: set MONGODB_URI (your MongoDB connection string), plus ADMIN_PASSWORD and
#   SESSION_SECRET — the server refuses to start without the last two
#   (a free MongoDB Atlas cluster, or mongodb://127.0.0.1:27017/laptop-shop
#   for a local MongoDB)
```

### One-time: import the existing catalog

Copies every `product-data/*.json` file into MongoDB (safe to re-run; it
upserts by slug):

```bash
npm run migrate
```

### Run the API

```bash
npm start        # or: npm run dev (restarts on file changes)
```

It listens on `http://localhost:4000` by default (`PORT` in `.env`).
`GET http://localhost:4000/health` should return `{"ok":true}`.

## Switching the site over

Once the server above is running somewhere reachable, point the frontend
at it by setting an environment variable Vite picks up at build time:

```bash
# in the project root (same folder as this project's package.json), in a
# .env or .env.local file — picked up by Vite via envDir in vite.config.js
# and vite.config.admin.js:
VITE_API_BASE_URL=https://your-api-host.example.com
```

With that set:
- The storefront (`services/api.js`) reads the live catalog from this API
  instead of the bundled `product-data/*.json` files.
- The admin panel (`services/admin/products.js`) writes new/edited
  products, stock changes, and deletions to this API — in addition to its
  existing local-file/localStorage behaviour, which keeps working as a
  fallback/offline copy.

Leave `VITE_API_BASE_URL` unset and nothing changes from today's behaviour.

## API

All endpoints are under `/api/products` and return/accept the same JSON
shape as `product-data/<slug>.json` (see `src/models/Product.js`).

| Method | Path                         | Purpose                                   |
|--------|------------------------------|--------------------------------------------|
| GET    | `/api/products`              | List products; query filters: `category`, `featured`, `brand`, `condition`, `useCase`, `useCases` (comma-separated), `minPrice`, `maxPrice`, `ram`, `storage`, `search` |
| GET    | `/api/products/:slug`        | Get one product                           |
| POST   | `/api/products`              | Create a product (owner "adds a laptop") — **admin login required** |
| PUT    | `/api/products/:slug`        | Update a product (slug itself is not changed by this; see note below) |
| PATCH  | `/api/products/:slug/stock`  | Update just the stock count               |
| DELETE | `/api/products/:slug`        | Remove a product                          |

A slug rename is handled client-side as create-under-new-slug +
delete-old-slug (see `services/admin/products.js`'s `save()`), since a
slug is also the product's URL and MongoDB's `_id` isn't the slug.

## Admin login, shop settings and photos

Anyone can **read** (`GET`) products, settings and photos. Every **write** needs
the admin to be signed in:

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/api/auth/login` | public | `{ "password": "..." }` → `{ token, expiresAt }` (8 hours). 5 wrong passwords lock that IP out for 15 minutes. |
| GET  | `/api/auth/me` | admin | Check a token is still valid. |
| POST / PUT / PATCH / DELETE | `/api/products...` | **admin** | Create, edit, change stock, delete products. |
| GET  | `/api/settings` | public | Shop name, address, city, PIN codes, hours, delivery charges, social links (`204` if none saved yet). |
| PUT  | `/api/settings` | **admin** | Save shop details (validated; same rules as the admin form). |
| POST | `/api/uploads` | **admin** | `{ "dataUrl": "data:image/webp;base64,..." }` → `{ url }`. WebP/PNG/JPEG only, ≤ 400 KB, file contents checked against the declared type. |
| GET  | `/api/uploads/:id` | public | The photo, cached for a year. |

Send the token as `Authorization: Bearer <token>`. The admin panel does this
for you when `VITE_API_BASE_URL` is set.

**Environment variables** (see `.env.example`): `ADMIN_PASSWORD` (8+ chars) and
`SESSION_SECRET` (16+ chars, random) are required — set them in your host's
dashboard, never in the repo. Set `TRUST_PROXY=true` behind a proxy/host so the
login and order limits see each visitor's real IP; otherwise all visitors share
one limit. Changing the admin password means changing `ADMIN_PASSWORD` and
restarting, which also signs out every open session.

**Two-step sign-in (optional):** `ADMIN_TOTP_SECRET` holds the value
created in Admin → Settings (the authenticator key plus 4 check characters). Empty means off. A value that is
mistyped is ignored with a warning in the log and in Admin → Settings. Lost
phone: remove the variable and redeploy.

`src/shopSettings.js` is an exact copy of the storefront's
`services/shopSettings.js` (the server is deployed on its own); a root test
fails if they drift apart: `cp services/shopSettings.js server/src/shopSettings.js`.

## Project layout

```
server/
  src/
    models/Product.js            Mongoose schema
    repositories/productRepository.js   All MongoDB queries live here
    routes/products.js            Express routes (depend on the repository's
                                   shape, not on Mongoose directly)
    app.js                        Express app factory (injectable repository)
    db.js                         Mongoose connect/disconnect
    index.js                      Real entrypoint: connect, then serve
  scripts/migrate-json-to-mongo.js
  tests/
    fakeProductRepository.js       In-memory stand-in for the repository
    products.routes.test.js        Full HTTP contract test, no DB needed
```

`routes.js` depends only on the repository's function shape
(`list/getBySlug/create/update/remove/updateStock/slugExists`), not on
Mongoose directly — that's what lets `tests/products.routes.test.js` test
every route over real HTTP, with real validation and error-handling, using
an in-memory fake repository instead of a MongoDB connection.

## Tests

```bash
npm test
```

Runs the API test suite (products, login and lockout, token tampering/expiry,
401 on every write route, settings, uploads — 29 tests)
against the real Express app, with `tests/fakeProductRepository.js`
standing in for MongoDB. No database or network access required.

## Hosting on Netlify Functions (no separate server)

`netlify/functions/api.mjs` wraps this same Express app as one Netlify Function, and `netlify.toml` rewrites `/api/*` and `/health` to it. The shop and the API then share one address: no sleeping free-tier server and no CORS.

Set these in Netlify (Site configuration → Environment variables), never in the repo:

| Variable | Notes |
|---|---|
| `MONGODB_URI` | Atlas connection string including the `/laptop-shop` database name |
| `ADMIN_PASSWORD` | 8+ characters |
| `SESSION_SECRET` | 16+ random characters |
| `ADMIN_TOTP_SECRET` | optional: turns on two-step sign-in (see above) |

Then set `VITE_API_BASE_URL` to the site's own address (for example `https://your-site.netlify.app`) and redeploy. Login and order limits are stored in MongoDB (`ratelimits`, auto-expiring), as is the 30-day sign-in history (`signins`), because serverless instances don't share memory. `npm start` here still works for running the API on any normal Node host.

## Orders

Checkout sends the cart to `POST /api/orders` (public). The server re-prices every line from the product database, checks stock and the delivery PIN, takes the sold units out of stock, and saves the order. One visitor can place 10 orders an hour and one phone number 5 a day (429 after that), because every order takes stock. Payment is always in person, so no request can mark an order as paid. `GET /api/orders` (admin) lists them newest first and `PATCH /api/orders/:id/fulfilment` marks one `done` or back to `open`. Admin → Orders is the screen for this. Without `VITE_API_BASE_URL` orders stay only in the customer's browser, so that screen has nothing to show.
