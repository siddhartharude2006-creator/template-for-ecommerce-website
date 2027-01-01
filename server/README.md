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
the change is live within a minute (see Caching) — no rebuild, no redeploy,
no developer in the loop.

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
| PATCH  | `/api/products/:slug/stock`  | Update just the stock count. Optional `expectedStock` (also for `PUT`): 409 `stock_changed` with the current `stock` if it is different by now |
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
| POST | `/api/problems` | public | A browser reports a script error. Scrubbed; 20 an hour per visitor, 300 in total. |
| POST | `/api/orders/track` | public | `{ id, phone }` → status, dates, items and totals of one order, nothing personal. One answer for a wrong number or phone; 20 wrong tries an hour per visitor. |
| GET | `/api/orders/summary` | **admin** | `{ open, newest }`, for the new-order alert. |
| PATCH | `/api/orders/:id/ready` | **admin** | `{ ready }`: an open order can be collected, or is on its way. |
| POST | `/api/orders/:id/uncancel` | **admin** | Opens a cancelled order again and takes its stock, or changes nothing (409). |
| GET / DELETE | `/api/problems` | **admin** | List or clear the problems of the last 30 days. |
| GET | `/api/reviews` | public | The 12 newest customer reviews that are not hidden. |
| GET | `/api/reviews/all` | **admin** | Every review, hidden ones too. |
| POST / PUT / DELETE | `/api/reviews`, `/api/reviews/:id` | **admin** | Add, change or hide, delete. At most 200; rules in `src/reviews.js`. |
| GET  | `/health` | public | `{ "ok": true }`: the API runs. Does not look at the database. |
| GET  | `/health?deep=1` | public | Asks the database too: 200, or 503 with `{ ok, db, settings }`. No reasons are given. Point an uptime monitor here. |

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

Runs the API test suite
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

## Caching

Netlify's CDN keeps a response from the function only when it sends `Netlify-CDN-Cache-Control`:

- Uploaded photos: a year. A new photo gets a new address.
- `GET /api/products`: a minute, one copy per query string. So a price or stock change can take a minute to show in lists. Product pages, cart checks and orders are never kept, and the admin asks with `?fresh=1`.
- Everything else is not kept. A deploy clears the kept copies.

## Orders

Checkout sends the cart to `POST /api/orders` (public). The server re-prices every line from the product database, checks stock and the delivery PIN, takes the sold units out of stock, and saves the order. One visitor can place 10 orders an hour and one phone number 5 a day (429 after that), because every order takes stock. Payment is always in person, so no request can mark an order as paid. `GET /api/orders` (admin) lists them newest first and `PATCH /api/orders/:id/fulfilment` marks one `done`, back to `open`, or `cancelled`. Only an open order can be cancelled; that puts its stock back once and is final. Admin → Orders is the screen for this. Without `VITE_API_BASE_URL` orders stay only in the customer's browser, so that screen has nothing to show.

Optional fields in `POST /api/orders`: `expectedTotal` (what the customer saw; 409 `price_changed` with the new totals if it differs) and `idempotencyKey` (a repeat returns the first order; 409 `in_progress` while that one is still being saved, or `order_cancelled`). After a lost connection the checkout asks `POST /api/orders/check` with the same key whether the order arrived.

`GET /api/orders?limit=50` returns one page: `{ orders, next, counts, openContacts }`, with optional `fulfilment`, `search` and `cursor` (the last `next`). Without `limit` it returns the newest 500 as a plain list. `PATCH /api/orders/:id/details` (admin) saves `{ note, serials: { "<slug>": ["..."] } }`; the note is never sent to customers. `POST /api/orders/:id/erase-customer` (admin) removes name, contact details, address and note from a finished order, for good.

## Database

**Together or not at all.** Taking stock and saving the order (and cancelling and returning stock) run in one MongoDB transaction (`src/repositories/transaction.js`). Transactions need a replica set, which Atlas always is. On a single local server the steps are taken back by code instead, which a crash halfway can prevent.

**No order twice.** `orders.onceKey` is a unique copy of `idempotencyKey`. It is a separate field because older orders don't have it, so the index can be built whatever is stored.

**Indexes**, created by Mongoose when the API starts. A test checks with `explain` that each query below uses its index and needs no extra sorting.

| Index | Used by |
|---|---|
| orders `fulfilment, createdAt, _id` | a tab of Admin → Orders, counts, open phone numbers |
| orders `createdAt, _id` | the All tab |
| orders `id`, `idempotencyKey`, `onceKey` | one order, a repeated order, the guard above |
| products `slug`, `category, name` | one product; the laptop, accessory and service lists |
| `ratelimits`, `signins`, `problems` (time) | deleting old rows, newest first |

Searching orders and products reads every row, which is fast enough for thousands; reviews are capped at 200. The older single indexes `orders.fulfilment` and `products.category` are no longer needed but do no harm.

**Connections.** `POOL` in `src/db.js`: 5 per copy of the function, idle ones closed after a minute. The free Atlas plan allows 500 in total.

**Tests with a real database:** `MONGODB_TEST_URI=mongodb://127.0.0.1:27017 npm test`. Never use the live shop's address. Transactions are only covered on a replica set.

## Errors

Every error is `{ "error": "a sentence for the reader" }`, sometimes with `errors` (by field) and a `code`: `stock_changed`, `price_changed`, `in_progress`, `unavailable` (503, database unreachable, with `Retry-After`) or `server_error` (500, with `ref`). `ref` is the same for the same fault and is shown to the owner in Admin → Dashboard → Website Health.

Server faults and browser script errors are stored in MongoDB (`problems`, one row per different fault, deleted after 30 days, at most 100 per kind). `src/problems.js` removes emails, long numbers, web addresses, keys and quoted values first; it can't recognise a name in the middle of a sentence, so never put customer details into an error message. Outages of the database itself are noted in memory and written when it is back, so some can be lost when Netlify stops the function.
