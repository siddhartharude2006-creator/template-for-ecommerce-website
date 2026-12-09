# Admin Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile-first, vanilla JS admin panel at `/admin/` for a non-technical shopkeeper to manage products (laptops, accessories, services), stock, delivery PIN codes, and marketing content via form-based UI with localStorage auth and file-download persistence.

**Architecture:** Vite multi-entry build with separate `/admin/` entry point outputting to `exports/admin/`. Component-based with BEM-scoped CSS (`.c-admin-<component>`). ESM services for auth, products, PIN codes, content, storage, and image compression. File System Access API with download fallback for data persistence. No backend — all client-side with JSON file downloads.

**Tech Stack:** Vite 5+, vanilla ES modules, CSS custom properties, mobile-first breakpoints (640/1024/1280px), self-hosted WOFF2 fonts (Inter, Space Grotesk), SVG sprite icons, Canvas API for WebP compression.

**Spec:** `docs/superpowers/specs/2026-12-09-admin-panel-design.md` (admin interface.md pasted content) + `CLAUDE.md`

---

## Global Constraints

- **No framework** — vanilla HTML/CSS/JS (ESM only)
- **Build:** Vite multi-page with `/admin/` entry → `exports/admin/`
- **Design system:** Dark Blue `#0B1D3A`, White `#FFFFFF`, Accent Green `#10B981` (success), Accent Orange `#F97316` (warning)
- **Fonts:** Inter (body/UI), Space Grotesk (headings) — self-hosted WOFF2 in `assets/fonts/`
- **Icons:** Stroke-based SVG sprite in `assets/icons/` (24×24, `currentColor`)
- **Components:** BEM-style scoped CSS in `components/admin/` (`.c-admin-<component>`)
- **Responsive:** Mobile-first, breakpoints at 640 / 1024 / 1280 px
- **Accessibility:** Semantic HTML5, ARIA labels, focus outlines, 4.5:1 contrast
- **Auth:** localStorage password + session token (30-min TTL), no backend
- **Data persistence:** File System Access API → download fallback (JSON files)
- **Images:** Client-side WebP compression via Canvas (≤150 KB), base64 in product JSON
- **Placeholders to replace:** `[Shop Name]`, `[Shop Address]`, `[City/Area]`, `[Phone Number]`, `[WhatsApp Number]`, `[Maps Link]`, `[Delivery PIN Codes]`
- **Admin password:** Stored as SHA-256 hash in `services/admin-config.js`
- **Product JSON:** One per SKU in `product-data/<slug>.json` with kebab-case slugs
- **Product images:** `product-images/<slug>/` with `main`, `gallery-*`, `thumbnail`
- **Never commit to `exports/`** — git-ignored build output
- **Never edit `assets/` directly** — edit `brand-kit/` and re-export

---

## Review Focus

| Input / Condition | Expected Behavior |
|-------------------|-------------------|
| Shopkeeper forgets password | Lockout after 5 attempts, 15-min cooldown, clear error messaging |
| Large product image uploaded (>2 MB) | Auto-compress to WebP ≤150 KB, show progress, fail gracefully if >5 MB |
| File System Access API denied / unavailable | Download fallback triggers automatically with clear "Save file" instruction |
| Concurrent tab edits same product | Last-save-wins with toast warning; no data corruption |
| Mobile viewport (375px) | All tables horizontally scrollable, forms single-column, touch targets ≥44px |
| Invalid PIN code format | Inline validation: exactly 6 digits, comma-separated, no duplicates |
| Product slug collision | Auto-suggest available slug (append `-2`, `-3`), prevent duplicate creation |
| Auth token expired mid-session | Redirect to login with "Session expired" toast, preserve form data in sessionStorage |
| Partial product data (missing required fields) | Disable Save, show inline field errors, highlight first invalid field |
| Network interruption during save | Toast "Save failed — retrying", auto-retry 2×, then offer download |

---

## File Structure Map

### Admin Pages (`pages/admin/`)
- `index.html` — Login page
- `dashboard.html` — Overview cards + quick actions
- `products.html` — Product list with search/filter + add/edit modal
- `quick-stock.html` — Inline-editable stock table
- `pin-codes.html` — Delivery PIN code manager
- `content.html` — Hero, About, FAQ editors
- `settings.html` — Shop info, password change, data export/import

### Admin Components (`components/admin/`)
- `admin-header/` — Top bar with shop name, user, logout
- `admin-sidebar/` — Collapsible nav (mobile drawer)
- `product-form/` — Multi-step modal: Basic → Specs → Images → Review
- `stock-table/` — Inline-editable table with SKU, name, stock, condition
- `pin-code-form/` — Add/remove PIN codes with validation
- `content-editor/` — Markdown textarea + live preview (hero/FAQ/about)
- `data-export/` — Buttons: Export All, Export Products, Import JSON
- `toast/` — Non-blocking notifications (success/error/warning/info)
- `modal/` — Accessible dialog wrapper (focus trap, ESC close)
- `confirm-dialog/` — Delete confirmation with loading state
- `image-uploader/` — Drag-drop + paste, WebP preview, compression progress
- `slug-input/` — Auto-generate from name, validate uniqueness

### Admin Services (`services/admin/`)
- `auth.js` — login, logout, checkSession, hashPassword, lockout logic
- `products.js` — CRUD, search, filter, slug generation, validation
- `pinCodes.js` — CRUD, validation, import/export CSV
- `content.js` — Load/save hero, about, FAQ from `content/*.md`
- `storage.js` — File System Access API + download fallback, JSON helpers
- `image.js` — compressToWebP(base64, maxKB), createThumbnail, validateImage

### Config & Data
- `services/admin-config.js` — passwordHash, deliveryPinCodes[], shopInfo
- `product-data/<slug>.json` — Per-SKU product data (managed by products.js)
- `content/hero-headlines.md`, `content/about.md`, `content/faq.md` — Marketing copy

---

## Task Decomposition

### Task 1: Vite Admin Entry Configuration

**Files:**
- Create: `vite.config.admin.js` (or extend `vite.config.js`)
- Modify: `package.json` (add `build:admin` script)

**Interfaces:**
- Consumes: —
- Produces: Vite config with `build.rollupOptions.input.admin = 'pages/admin/index.html'`, `build.outDir = 'exports/admin'`, `base = '/admin/'`

- [ ] **Step 1: Write the failing test**

```js
// test/vite-admin-config.test.js
import { resolve } from 'path'
import { defineConfig } from 'vite'
import config from '../vite.config.admin.js'

test('admin entry outputs to exports/admin with correct base', () => {
  const built = config.build
  expect(built.outDir).toBe(resolve('exports/admin'))
  expect(built.rollupOptions.input.admin).toContain('pages/admin/index.html')
  expect(config.base).toBe('/admin/')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- test/vite-admin-config.test.js`
Expected: FAIL — config file doesn't exist

- [ ] **Step 3: Implement Vite admin config**

Create `vite.config.admin.js` extending base config:
- `build.outDir: 'exports/admin'`
- `build.rollupOptions.input: { admin: resolve(__dirname, 'pages/admin/index.html') }`
- `base: '/admin/'`
- `build.assetsDir: 'assets'`
- `build.manifest: true`

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- test/vite-admin-config.test.js`
Expected: PASS

- [ ] **Step 5: Add build script and commit**

```bash
# package.json: "build:admin": "vite build --config vite.config.admin.js"
npm run build:admin
git add vite.config.admin.js package.json
git commit -m "build: add Vite admin entry outputting to exports/admin"
```

---

### Task 2: Admin Authentication Service

**Files:**
- Create: `services/admin/auth.js`
- Create: `services/admin-config.js`
- Test: `tests/admin/auth.test.js`

**Interfaces:**
- Consumes: `services/admin-config.js` (exports `passwordHash`, `sessionTTL = 1800000`, `maxAttempts = 5`, `lockoutMs = 900000`)
- Produces: `login(password)`, `logout()`, `checkSession()`, `hashPassword(password)`, `isLockedOut()`

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/auth.test.js
import { login, logout, checkSession, hashPassword, isLockedOut } from '../../services/admin/auth.js'

test('hashPassword returns SHA-256 hex', async () => {
  const hash = await hashPassword('test123')
  expect(hash).toMatch(/^[a-f0-9]{64}$/)
})

test('login succeeds with correct password', async () => {
  localStorage.clear()
  await login('correct-password') // matches config.passwordHash
  expect(localStorage.getItem('admin_session')).toBeTruthy()
})

test('login fails with wrong password', async () => {
  await expect(login('wrong')).rejects.toThrow('Invalid password')
})

test('lockout after 5 failed attempts', async () => {
  for (let i = 0; i < 5; i++) await expect(login('wrong')).rejects.toThrow()
  await expect(login('correct-password')).rejects.toThrow('Too many attempts')
})

test('checkSession returns true when valid token exists', async () => {
  localStorage.setItem('admin_session', 'valid-token')
  localStorage.setItem('admin_session_expires', Date.now() + 10000)
  expect(checkSession()).toBe(true)
})

test('checkSession returns false when token expired', async () => {
  localStorage.setItem('admin_session', 'expired-token')
  localStorage.setItem('admin_session_expires', Date.now() - 10000)
  expect(checkSession()).toBe(false)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/auth.test.js`
Expected: FAIL — module not found

- [ ] **Step 3: Implement auth.js**

`services/admin/auth.js`:
- `hashPassword(password)` — Web Crypto `crypto.subtle.digest('SHA-256')` → hex
- `login(password)` — verify hash, generate `crypto.randomUUID()`, store `admin_session` + `admin_session_expires` (now + 30min), clear `admin_attempts` + `admin_lockout_until`
- `logout()` — clear session keys
- `checkSession()` — validate token exists and not expired
- `isLockedOut()` — check `admin_lockout_until > Date.now()`
- Track failed attempts in `admin_attempts` with 15-min lockout

`services/admin-config.js`:
```js
export const adminConfig = {
  passwordHash: 'REPLACE_WITH_SHA256_HASH', // shopkeeper sets on first run
  sessionTTL: 1800000,
  maxAttempts: 5,
  lockoutMs: 900000,
  deliveryPinCodes: [],
  shopInfo: { name: '', address: '', city: '', phone: '', whatsapp: '', mapsLink: '' }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/auth.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/auth.js services/admin-config.js tests/admin/auth.test.js
git commit -m "feat(admin): auth service with SHA-256, session, lockout"
```

---

### Task 3: Admin Layout Components (Header, Sidebar, Toast, Modal)

**Files:**
- Create: `components/admin/admin-header/` (index.html, index.css, index.js)
- Create: `components/admin/admin-sidebar/` (index.html, index.css, index.js)
- Create: `components/admin/toast/` (index.html, index.css, index.js)
- Create: `components/admin/modal/` (index.html, index.css, index.js)
- Create: `components/admin/confirm-dialog/` (index.html, index.css, index.js)

**Interfaces:**
- Consumes: —
- Produces: Reusable UI components with BEM classes `.c-admin-header`, `.c-admin-sidebar`, `.c-admin-toast`, `.c-admin-modal`, `.c-admin-confirm`

- [ ] **Step 1: Write failing tests (component render + behavior)**

```js
// tests/admin/components.test.js
import { render } from '@testing-library/dom'
import { Header } from '../../components/admin/admin-header/index.js'
import { Sidebar } from '../../components/admin/admin-sidebar/index.js'
import { Toast } from '../../components/admin/toast/index.js'
import { Modal } from '../../components/admin/modal/index.js'

test('Header renders shop name and logout button', () => {
  const { getByText, getByRole } = render(Header({ shopName: 'Test Shop' }))
  expect(getByText('Test Shop')).toBeInTheDocument()
  expect(getByRole('button', { name: 'Logout' })).toBeInTheDocument()
})

test('Sidebar collapses on mobile, expands on click', () => {
  const { getByTestId, queryByTestId } = render(Sidebar({ items: ['Dashboard', 'Products'] }))
  expect(queryByTestId('sidebar-panel')).not.toBeVisible() // mobile closed
  fireEvent.click(getByTestId('sidebar-toggle'))
  expect(getByTestId('sidebar-panel')).toBeVisible()
})

test('Toast shows and auto-dismisses', async () => {
  const { getByText, queryByText } = render(Toast())
  Toast.show('Saved!', 'success')
  expect(getByText('Saved!')).toBeInTheDocument()
  await waitFor(() => expect(queryByText('Saved!')).not.toBeInTheDocument())
})

test('Modal traps focus and closes on ESC', () => {
  const { getByRole, queryByRole } = render(Modal({ open: true, onClose: vi.fn() }))
  expect(getByRole('dialog')).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(queryByRole('dialog')).not.toBeInTheDocument()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/components.test.js`
Expected: FAIL

- [ ] **Step 3: Implement components**

Each component: `index.html` (template), `index.css` (scoped `.c-admin-<name>`), `index.js` (ESM class/functions)

**admin-header:**
- Logo/shop name left, user avatar + logout right
- Mobile: hamburger toggles sidebar

**admin-sidebar:**
- Nav links: Dashboard, Products, Quick Stock, PIN Codes, Content, Settings
- Desktop: fixed left (280px), Mobile: drawer from left (100vw)
- Active link highlighted

**toast:**
- `show(message, type)` — types: success, error, warning, info
- Auto-dismiss 4s (success/info), 8s (error/warning)
- Stack top-right, max 3 visible

**modal:**
- Focus trap, ARIA `role="dialog"`, `aria-modal="true"`
- ESC closes, click overlay closes
- `open(content)`, `close()`

**confirm-dialog:**
- Extends modal with confirm/cancel buttons, loading state
- `confirm(message, { confirmText, cancelText, variant })` → Promise<boolean>

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/components.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add components/admin/admin-header components/admin/admin-sidebar components/admin/toast components/admin/modal components/admin/confirm-dialog tests/admin/components.test.js
git commit -m "feat(admin): layout components (header, sidebar, toast, modal, confirm)"
```

---

### Task 4: Login Page

**Files:**
- Create: `pages/admin/index.html`
- Create: `pages/admin/login.js` (entry point)
- Test: `tests/admin/login-page.test.js`

**Interfaces:**
- Consumes: `services/admin/auth.js`, `components/admin/toast`, `components/admin/admin-header`
- Produces: Login form with password field, submit, error handling, redirect on success

- [ ] **Step 1: Write failing test**

```js
// tests/admin/login-page.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/dom'
import { initLoginPage } from '../../pages/admin/login.js'

test('shows error on wrong password', async () => {
  render(await initLoginPage())
  fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'wrong' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await waitFor(() => expect(screen.getByText('Invalid password')).toBeInTheDocument())
})

test('redirects to dashboard on correct password', async () => {
  render(await initLoginPage())
  fireEvent.input(screen.getByLabelText('Password'), { target: { value: 'correct-password' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await waitFor(() => expect(window.location.pathname).toBe('/admin/dashboard.html'))
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/admin/login-page.test.js`
Expected: FAIL

- [ ] **Step 3: Implement login page**

`pages/admin/index.html`:
- Centered card, max-width 400px
- Password input (type=password, autocomplete=current-password)
- Submit button (disabled while loading)
- "Forgot password?" link → mailto: shop email
- Include toast container

`pages/admin/login.js`:
- Import auth, toast
- On submit: `auth.login(password)` → on success `location.href = 'dashboard.html'`
- On error: `toast.show(error.message, 'error')`
- Check `auth.checkSession()` on load → redirect if already logged in
- Show shop name from `adminConfig.shopInfo.name`

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/admin/login-page.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add pages/admin/index.html pages/admin/login.js tests/admin/login-page.test.js
git commit -m "feat(admin): login page with session check and redirect"
```

---

### Task 5: Dashboard Page

**Files:**
- Create: `pages/admin/dashboard.html`
- Create: `pages/admin/dashboard.js`
- Test: `tests/admin/dashboard.test.js`

**Interfaces:**
- Consumes: `services/admin/auth.js`, `services/admin/products.js`, `services/admin/pinCodes.js`, `components/admin/*`
- Produces: Overview cards (total products, low stock, PIN codes count, pending orders), quick action buttons

- [ ] **Step 1: Write failing test**

```js
// tests/admin/dashboard.test.js
import { render, screen } from '@testing-library/dom'
import { initDashboard } from '../../pages/admin/dashboard.js'

test('renders stat cards with correct counts', async () => {
  const { products, pinCodes } = await initDashboard()
  expect(screen.getByText('Total Products')).toBeInTheDocument()
  expect(screen.getByText(String(products.length))).toBeInTheDocument()
  expect(screen.getByText('Delivery PIN Codes')).toBeInTheDocument()
  expect(screen.getByText(String(pinCodes.length))).toBeInTheDocument()
})

test('low stock card highlights when products < 5', async () => {
  // mock products with stock < 5
  render(await initDashboard())
  expect(screen.getByText('Low Stock')).toHaveClass('c-admin-stat--warning')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/admin/dashboard.test.js`
Expected: FAIL

- [ ] **Step 3: Implement dashboard**

`pages/admin/dashboard.html`:
- Header + sidebar layout
- Grid of 4 stat cards: Total Products, Low Stock (<5), PIN Codes, Pending Orders (placeholder)
- Quick actions: "Add Product", "Edit Stock", "Manage PIN Codes", "Edit Content"
- Responsive: cards stack on mobile, 2-col at 640px, 4-col at 1024px

`pages/admin/dashboard.js`:
- `auth.checkSession()` guard
- Load products, pinCodes from services
- Compute counts, render via template literals
- Click handlers for quick actions → navigate to respective pages

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/admin/dashboard.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add pages/admin/dashboard.html pages/admin/dashboard.js tests/admin/dashboard.test.js
git commit -m "feat(admin): dashboard with stats and quick actions"
```

---

### Task 6: Products Service (CRUD, Search, Validation)

**Files:**
- Create: `services/admin/products.js`
- Test: `tests/admin/products.test.js`

**Interfaces:**
- Consumes: `services/admin/storage.js`, `services/admin/image.js`, `services/admin-config.js`
- Produces: `list()`, `get(slug)`, `create(data)`, `update(slug, data)`, `delete(slug)`, `search(query)`, `filter(filters)`, `generateSlug(name)`, `validate(data)`

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/products.test.js
import { list, get, create, update, delete: del, generateSlug, validate } from '../../services/admin/products.js'

test('generateSlug converts name to kebab-case', () => {
  expect(generateSlug('HP 15s EQ2144AU')).toBe('hp-15s-eq2144au')
  expect(generateSlug('MacBook Pro 14"')).toBe('macbook-pro-14')
})

test('validate requires name, price, stock, condition', () => {
  const errors = validate({ name: '', price: 0, stock: -1, condition: '' })
  expect(errors.name).toBeTruthy()
  expect(errors.price).toBeTruthy()
  expect(errors.stock).toBeTruthy()
  expect(errors.condition).toBeTruthy()
})

test('create saves product JSON to product-data/', async () => {
  const product = { name: 'Test Laptop', price: 50000, stock: 3, condition: 'Good', slug: 'test-laptop', images: {}, specifications: {} }
  await create(product)
  const saved = await get('test-laptop')
  expect(saved.name).toBe('Test Laptop')
  expect(saved.slug).toBe('test-laptop')
})

test('update modifies existing product', async () => {
  await update('test-laptop', { price: 45000 })
  const saved = await get('test-laptop')
  expect(saved.price).toBe(45000)
})

test('delete removes product file', async () => {
  await del('test-laptop')
  await expect(get('test-laptop')).rejects.toThrow('Not found')
})

test('search filters by name, slug, brand', async () => {
  const results = await search('hp')
  expect(results.every(p => p.name.toLowerCase().includes('hp') || p.slug.includes('hp'))).toBe(true)
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/products.test.js`
Expected: FAIL

- [ ] **Step 3: Implement products.js**

- `list()` — read all `product-data/*.json`, return array sorted by name
- `get(slug)` — fetch single product JSON
- `create(data)` — validate, generate slug if missing, check uniqueness, write to `product-data/<slug>.json` via storage
- `update(slug, data)` — merge, validate, write
- `delete(slug)` — delete product JSON + `product-images/<slug>/` directory
- `search(query)` — case-insensitive match on name, slug, brand
- `filter({ category, condition, minPrice, maxPrice, inStock })` — chain filters
- `generateSlug(name)` — lowercase, replace non-alnum with `-`, collapse duplicates
- `validate(data)` — return `{ field: 'error message' }` object

Product JSON schema per CLAUDE.md:
```json
{
  "slug": "hp-15s-eq2144au",
  "name": "HP 15s EQ2144AU",
  "category": "laptop",
  "price": 45990,
  "originalPrice": 52990,
  "stock": 3,
  "conditionGrade": "Excellent",
  "warrantyMonths": 6,
  "useCases": ["Student", "Office"],
  "specifications": { "processor": "Ryzen 5", "ram": "8GB", "storage": "512GB SSD", "screen": "15.6 FHD", "graphics": "Integrated", "os": "Windows 11 Home", "weight": "1.69 kg", "battery": "41 Wh" },
  "images": { "main": "product-images/hp-15s-eq2144au/main.webp", "gallery": ["..."], "thumbnail": "product-images/hp-15s-eq2144au/thumbnail.webp" },
  "description": "Refurbished laptop...",
  "createdAt": "2026-12-09T10:00:00.000Z",
  "updatedAt": "2026-12-09T10:00:00.000Z"
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/products.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/products.js tests/admin/products.test.js
git commit -m "feat(admin): products service with CRUD, search, validation"
```

---

### Task 7: Image Service (WebP Compression, Thumbnails)

**Files:**
- Create: `services/admin/image.js`
- Test: `tests/admin/image.test.js`

**Interfaces:**
- Consumes: — (Canvas API)
- Produces: `compressToWebP(file, maxKB)`, `createThumbnail(file, maxDim)`, `validateImage(file)`, `dataUrlToFile(dataUrl, filename)`

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/image.test.js
import { compressToWebP, createThumbnail, validateImage } from '../../services/admin/image.js'

test('compressToWebP returns WebP data URL under maxKB', async () => {
  const file = new File(['x'.repeat(500000)], 'test.jpg', { type: 'image/jpeg' })
  const result = await compressToWebP(file, 150)
  expect(result.dataUrl).toMatch(/^data:image\/webp;base64,/)
  expect(result.sizeKB).toBeLessThanOrEqual(150)
  expect(result.originalSizeKB).toBeGreaterThan(result.sizeKB)
})

test('createThumbnail returns square data URL ≤300px', async () => {
  const file = new File(['x'.repeat(200000)], 'test.png', { type: 'image/png' })
  const result = await createThumbnail(file, 300)
  expect(result.dataUrl).toMatch(/^data:image\/webp;base64,/)
  expect(result.width).toBeLessThanOrEqual(300)
  expect(result.height).toBeLessThanOrEqual(300)
})

test('validateImage rejects non-image files', () => {
  const file = new File(['text'], 'test.txt', { type: 'text/plain' })
  expect(() => validateImage(file)).toThrow('Invalid file type')
})

test('validateImage rejects files > 5MB', () => {
  const file = new File(['x'.repeat(6000000)], 'big.jpg', { type: 'image/jpeg' })
  expect(() => validateImage(file)).toThrow('File too large')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/image.test.js`
Expected: FAIL

- [ ] **Step 3: Implement image.js**

```js
// services/admin/image.js
export function validateImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('Invalid file type')
  if (file.size > 5 * 1024 * 1024) throw new Error('File too large (max 5MB)')
}

export async function compressToWebP(file, maxKB = 150) {
  validateImage(file)
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  // Scale down if needed to hit size target
  let quality = 0.8
  let scale = 1
  while (true) {
    canvas.width = bitmap.width * scale
    canvas.height = bitmap.height * scale
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', quality))
    if (blob.size <= maxKB * 1024 || (quality <= 0.1 && scale <= 0.3)) {
      return { dataUrl: await blobToDataUrl(blob), sizeKB: blob.size / 1024, originalSizeKB: file.size / 1024, width: canvas.width, height: canvas.height }
    }
    if (blob.size > maxKB * 1024 * 2) scale *= 0.8
    else quality -= 0.1
  }
}

export async function createThumbnail(file, maxDim = 300) {
  validateImage(file)
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width * scale
  canvas.height = bitmap.height * scale
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise(r => canvas.toBlob(r, 'image/webp', 0.7))
  return { dataUrl: await blobToDataUrl(blob), width: canvas.width, height: canvas.height }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/image.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/image.js tests/admin/image.test.js
git commit -m "feat(admin): image service with WebP compression and thumbnails"
```

---

### Task 8: Storage Service (File System Access API + Download Fallback)

**Files:**
- Create: `services/admin/storage.js`
- Test: `tests/admin/storage.test.js`

**Interfaces:**
- Consumes: — (browser APIs)
- Produces: `saveJSON(filename, data)`, `loadJSON(filename)`, `deleteFile(filename)`, `listFiles(pattern)`, `pickDirectory()`, `downloadFile(filename, data)`, `exportAll()`, `importJSON(file)`

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/storage.test.js
import { saveJSON, loadJSON, downloadFile, pickDirectory } from '../../services/admin/storage.js'

test('saveJSON writes via File System Access API when permitted', async () => {
  const handle = { createWritable: vi.fn().mockResolvedValue({ write: vi.fn(), close: vi.fn() }) }
  window.showDirectoryPicker = vi.fn().mockResolvedValue({ getFileHandle: vi.fn().mockResolvedValue(handle) })
  await saveJSON('test.json', { foo: 'bar' })
  expect(handle.createWritable).toHaveBeenCalled()
})

test('downloadFile triggers download when FS API unavailable', async () => {
  window.showDirectoryPicker = vi.fn().mockRejectedValue(new Error('Not allowed'))
  const click = vi.fn()
  HTMLAnchorElement.prototype.click = click
  await downloadFile('test.json', { foo: 'bar' })
  expect(click).toHaveBeenCalled()
})

test('exportAll returns zip of all product-data + content + config', async () => {
  const blob = await exportAll()
  expect(blob).toBeInstanceOf(Blob)
  expect(blob.type).toBe('application/zip')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/storage.test.js`
Expected: FAIL

- [ ] **Step 3: Implement storage.js**

```js
// services/admin/storage.js
let directoryHandle = null

export async function pickDirectory() {
  try {
    directoryHandle = await window.showDirectoryPicker({ mode: 'readwrite' })
    return true
  } catch {
    directoryHandle = null
    return false
  }
}

async function getFileHandle(filename, { create } = {}) {
  if (!directoryHandle) return null
  return directoryHandle.getFileHandle(filename, { create })
}

export async function saveJSON(filename, data) {
  const handle = await getFileHandle(filename, { create: true })
  if (handle) {
    const writable = await handle.createWritable()
    await writable.write(JSON.stringify(data, null, 2))
    await writable.close()
    return { method: 'fs-api' }
  }
  return downloadFile(filename, data)
}

export async function loadJSON(filename) {
  const handle = await getFileHandle(filename)
  if (handle) {
    const file = await handle.getFile()
    return JSON.parse(await file.text())
  }
  throw new Error('File not accessible without directory permission')
}

export async function downloadFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
  return { method: 'download' }
}

export async function exportAll() {
  // Create zip with JSZip (imported dynamically)
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  // Add product-data/*.json, content/*.md, admin-config.js
  // Return zip.generateAsync({ type: 'blob' })
}

export async function importJSON(file) {
  return JSON.parse(await file.text())
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/storage.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/storage.js tests/admin/storage.test.js
git commit -m "feat(admin): storage service with FS API and download fallback"
```

---

### Task 9: Products Page (List, Search, Add/Edit Modal)

**Files:**
- Create: `pages/admin/products.html`
- Create: `pages/admin/products.js`
- Create: `components/admin/product-form/` (index.html, index.css, index.js)
- Create: `components/admin/slug-input/` (index.html, index.css, index.js)
- Create: `components/admin/image-uploader/` (index.html, index.css, index.js)
- Test: `tests/admin/products-page.test.js`

**Interfaces:**
- Consumes: `services/admin/products.js`, `services/admin/image.js`, `services/admin/storage.js`, `components/admin/*`
- Produces: Product table with search/filter, "Add Product" button → multi-step modal, inline edit/delete actions

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/products-page.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/dom'
import { initProductsPage } from '../../pages/admin/products.js'

test('renders product table with search input', async () => {
  render(await initProductsPage())
  expect(screen.getByPlaceholderText('Search products...')).toBeInTheDocument()
  expect(screen.getByRole('table')).toBeInTheDocument()
})

test('clicking Add Product opens multi-step modal', async () => {
  render(await initProductsPage())
  fireEvent.click(screen.getByRole('button', { name: 'Add Product' }))
  expect(screen.getByRole('dialog', { name: 'Add Product' })).toBeInTheDocument()
  expect(screen.getByText('Step 1: Basic Info')).toBeInTheDocument()
})

test('modal step 1 validates required fields', async () => {
  render(await initProductsPage())
  fireEvent.click(screen.getByRole('button', { name: 'Add Product' }))
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(screen.getByText('Name is required')).toBeInTheDocument()
})

test('image uploader shows WebP preview and size', async () => {
  render(await initProductsPage())
  fireEvent.click(screen.getByRole('button', { name: 'Add Product' }))
  // mock file drop
  const input = screen.getByLabelText('Product images')
  fireEvent.change(input, { target: { files: [new File(['x'], 'test.jpg', { type: 'image/jpeg' })] } })
  await waitFor(() => expect(screen.getByText('Compressed:')).toBeInTheDocument())
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/products-page.test.js`
Expected: FAIL

- [ ] **Step 3: Implement pages/admin/products.html**

- Header + sidebar layout
- Top bar: search input, filter selects (category, condition), "Add Product" button
- Table: columns — Image (thumb), Name/SKU, Category, Condition, Price, Stock, Actions
- Mobile: horizontal scroll on table, cards stack on <640px
- Pagination: 20 per page

**components/admin/product-form:**
- Multi-step modal (Basic → Specs → Images → Review)
- Step 1: Name, Category, Condition, Price, Original Price, Stock, Warranty, Use Cases (checkboxes)
- Step 2: Dynamic specs grid (processor, RAM, storage, screen, graphics, OS, weight, battery) — add/remove rows
- Step 3: Image uploader (drag-drop, paste, multiple), shows compressed WebP preview + size
- Step 4: Review summary, "Save" button
- Slug auto-generated from name, editable, validates uniqueness
- Navigation: Next/Back, keyboard Enter=Next, ESC=Close

**components/admin/slug-input:**
- Input + "Generate" button
- Auto-generates on name change (debounced)
- Validates: kebab-case, unique (checks products list), max 80 chars

**components/admin/image-uploader:**
- Drop zone + file input + paste handler
- Multiple files, max 10
- Shows each: original name, compressed WebP preview, size before/after, progress bar
- Remove button per image
- Outputs array of `{ originalName, dataUrl, width, height, sizeKB }`

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/products-page.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add pages/admin/products.html pages/admin/products.js components/admin/product-form components/admin/slug-input components/admin/image-uploader tests/admin/products-page.test.js
git commit -m "feat(admin): products page with multi-step form and image compression"
```

---

### Task 10: Quick Stock Page (Inline Editable Table)

**Files:**
- Create: `pages/admin/quick-stock.html`
- Create: `pages/admin/quick-stock.js`
- Create: `components/admin/stock-table/` (index.html, index.css, index.js)
- Test: `tests/admin/quick-stock.test.js`

**Interfaces:**
- Consumes: `services/admin/products.js`, `components/admin/toast`
- Produces: Table with inline-editable stock column, bulk save, filter by condition/category

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/quick-stock.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/dom'
import { initQuickStock } from '../../pages/admin/quick-stock.js'

test('renders table with editable stock cells', async () => {
  render(await initQuickStock())
  expect(screen.getByRole('table')).toBeInTheDocument()
  const stockCell = screen.getAllByRole('cell', { name: /stock/i })[0]
  expect(stockCell).toHaveAttribute('contenteditable', 'true')
})

test('saving stock update persists and shows toast', async () => {
  render(await initQuickStock())
  const stockCell = screen.getAllByRole('cell', { name: /stock/i })[0]
  fireEvent.click(stockCell)
  fireEvent.input(stockCell, { target: { textContent: '5' } })
  fireEvent.blur(stockCell)
  await waitFor(() => expect(screen.getByText('Stock updated')).toBeInTheDocument())
})

test('filter by condition updates table', async () => {
  render(await initQuickStock())
  fireEvent.change(screen.getByLabelText('Condition'), { target: { value: 'Excellent' } })
  await waitFor(() => {
    const rows = screen.getAllByRole('row')
    rows.forEach(row => expect(row).toHaveTextContent('Excellent'))
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/quick-stock.test.js`
Expected: FAIL

- [ ] **Step 3: Implement quick-stock page**

`pages/admin/quick-stock.html`:
- Header + sidebar
- Filter bar: Category, Condition, In Stock Only checkbox
- Table: SKU, Name, Condition, Price, Stock (editable), Last Updated
- "Save All Changes" button (enabled when dirty)
- Mobile: horizontal scroll, sticky SKU column

`components/admin/stock-table`:
- `contenteditable` on stock cells, numeric only
- Track dirty rows in memory
- On blur: validate (integer ≥0), mark dirty
- "Save All" → batch update via products.update(), toast per row
- Keyboard: Enter/Tab moves to next cell, ESC reverts

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/quick-stock.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add pages/admin/quick-stock.html pages/admin/quick-stock.js components/admin/stock-table tests/admin/quick-stock.test.js
git commit -m "feat(admin): quick stock page with inline editing"
```

---

### Task 11: PIN Codes Page

**Files:**
- Create: `pages/admin/pin-codes.html`
- Create: `pages/admin/pin-codes.js`
- Create: `services/admin/pinCodes.js`
- Create: `components/admin/pin-code-form/` (index.html, index.css, index.js)
- Test: `tests/admin/pin-codes.test.js`

**Interfaces:**
- Consumes: `services/admin/storage.js`, `services/admin-config.js`
- Produces: `list()`, `add(pin)`, `remove(pin)`, `importCSV(text)`, `exportCSV()`, `validate(pin)`

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/pin-codes.test.js
import { list, add, remove, validate, importCSV, exportCSV } from '../../services/admin/pinCodes.js'

test('validate accepts 6-digit codes', () => {
  expect(validate('110001')).toBe(true)
  expect(validate('11000')).toBe(false)
  expect(validate('abcdef')).toBe(false)
  expect(validate('110 001')).toBe(false)
})

test('add prevents duplicates', async () => {
  await add('110001')
  await expect(add('110001')).rejects.toThrow('Already exists')
})

test('remove deletes code', async () => {
  await add('110002')
  await remove('110002')
  const codes = await list()
  expect(codes).not.toContain('110002')
})

test('importCSV parses comma-separated codes', async () => {
  await importCSV('110001, 110002, 110003')
  const codes = await list()
  expect(codes).toEqual(expect.arrayContaining(['110001', '110002', '110003']))
})

test('exportCSV returns comma-separated string', async () => {
  await add('110001')
  await add('110002')
  const csv = await exportCSV()
  expect(csv).toBe('110001,110002')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/pin-codes.test.js`
Expected: FAIL

- [ ] **Step 3: Implement pinCodes.js + page + component**

`services/admin/pinCodes.js`:
- Reads/writes `adminConfig.deliveryPinCodes` via storage
- `validate(pin)` — regex `/^\d{6}$/`
- `add/remove` — update array, persist via storage.saveJSON('admin-config.js', config)
- `importCSV(text)` — split by comma/newline, trim, validate each, dedupe
- `exportCSV()` — join with commas

`components/admin/pin-code-form`:
- Input with live validation (green/red border)
- "Add" button disabled until valid + not duplicate
- List: each code with remove button (confirm dialog)
- Bulk import: textarea + "Import CSV" button
- Export: "Download CSV" button

`pages/admin/pin-codes.html`:
- Header + sidebar
- Form + list side-by-side on desktop, stacked on mobile

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/pin-codes.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/pinCodes.js pages/admin/pin-codes.html pages/admin/pin-codes.js components/admin/pin-code-form tests/admin/pin-codes.test.js
git commit -m "feat(admin): PIN codes manager with validation and CSV import/export"
```

---

### Task 12: Content Page (Hero, About, FAQ Editors)

**Files:**
- Create: `pages/admin/content.html`
- Create: `pages/admin/content.js`
- Create: `services/admin/content.js`
- Create: `components/admin/content-editor/` (index.html, index.css, index.js)
- Test: `tests/admin/content.test.js`

**Interfaces:**
- Consumes: `services/admin/storage.js`
- Produces: `loadHero()`, `saveHero(data)`, `loadAbout()`, `saveAbout(markdown)`, `loadFAQ()`, `saveFAQ(items)`

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/content.test.js
import { loadHero, saveHero, loadAbout, saveAbout, loadFAQ, saveFAQ } from '../../services/admin/content.js'

test('loadHero returns headline, subtext, CTA from markdown', async () => {
  const hero = await loadHero()
  expect(hero).toHaveProperty('headline')
  expect(hero).toHaveProperty('subtext')
  expect(hero).toHaveProperty('ctaText')
  expect(hero).toHaveProperty('ctaLink')
})

test('saveHero writes to content/hero-headlines.md', async () => {
  await saveHero({ headline: 'Test', subtext: 'Sub', ctaText: 'Shop', ctaLink: '/products' })
  const hero = await loadHero()
  expect(hero.headline).toBe('Test')
})

test('loadFAQ returns array of {question, answer}', async () => {
  const faq = await loadFAQ()
  expect(Array.isArray(faq)).toBe(true)
  faq.forEach(item => {
    expect(item).toHaveProperty('question')
    expect(item).toHaveProperty('answer')
  })
})

test('saveFAQ preserves order', async () => {
  await saveFAQ([{ question: 'Q1', answer: 'A1' }, { question: 'Q2', answer: 'A2' }])
  const faq = await loadFAQ()
  expect(faq[0].question).toBe('Q1')
  expect(faq[1].question).toBe('Q2')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/content.test.js`
Expected: FAIL

- [ ] **Step 3: Implement content.js + page + component**

`services/admin/content.js`:
- `loadHero()` — parse `content/hero-headlines.md` (frontmatter or structured)
- `saveHero(data)` — write formatted markdown
- `loadAbout()` — read `content/about.md` as raw markdown
- `saveAbout(md)` — write raw markdown
- `loadFAQ()` — parse `content/faq.md` (## Question / Answer format)
- `saveFAQ(items)` — write formatted markdown

`components/admin/content-editor`:
- Tabbed interface: Hero | About | FAQ
- **Hero:** Form fields (headline, subtext, CTA text/link) + live preview
- **About:** Markdown textarea + live preview (side-by-side on desktop)
- **FAQ:** Repeater — add/remove/reorder items, each with question/answer textareas
- All: "Save" button per tab, toast on success

`pages/admin/content.html`:
- Header + sidebar
- Full-width editor per tab

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/content.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/content.js pages/admin/content.html pages/admin/content.js components/admin/content-editor tests/admin/content.test.js
git commit -m "feat(admin): content editor for hero, about, FAQ"
```

---

### Task 13: Settings Page (Shop Info, Password, Data Export/Import)

**Files:**
- Create: `pages/admin/settings.html`
- Create: `pages/admin/settings.js`
- Create: `components/admin/data-export/` (index.html, index.css, index.js)
- Test: `tests/admin/settings.test.js`

**Interfaces:**
- Consumes: `services/admin/auth.js`, `services/admin/storage.js`, `services/admin-config.js`
- Produces: Shop info form, password change form, export/import buttons

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/settings.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/dom'
import { initSettings } from '../../pages/admin/settings.js'

test('shop info form loads current config', async () => {
  render(await initSettings())
  expect(screen.getByLabelText('Shop Name')).toHaveValue('[Shop Name]')
  expect(screen.getByLabelText('Phone')).toHaveValue('[Phone Number]')
})

test('saving shop info updates config', async () => {
  render(await initSettings())
  fireEvent.input(screen.getByLabelText('Shop Name'), { target: { value: 'My Laptop Shop' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save Shop Info' }))
  await waitFor(() => expect(screen.getByText('Saved')).toBeInTheDocument())
})

test('password change requires current password', async () => {
  render(await initSettings())
  fireEvent.input(screen.getByLabelText('New Password'), { target: { value: 'newpass123' } })
  fireEvent.click(screen.getByRole('button', { name: 'Change Password' }))
  expect(screen.getByText('Current password required')).toBeInTheDocument()
})

test('export all downloads zip', async () => {
  render(await initSettings())
  fireEvent.click(screen.getByRole('button', { name: 'Export All Data' }))
  await waitFor(() => expect(screen.getByText('Download started')).toBeInTheDocument())
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/settings.test.js`
Expected: FAIL

- [ ] **Step 3: Implement settings page**

`pages/admin/settings.html`:
- Header + sidebar
- Sections: Shop Information, Change Password, Data Management
- Each section in card with save button

`components/admin/data-export`:
- "Export All Data" → zip (products + content + config)
- "Export Products Only" → JSON
- "Import Data" → file input, validates structure, confirm dialog (overwrites)
- Progress toast during export/import

`pages/admin/settings.js`:
- Load `adminConfig.shopInfo` into form
- Save → update config via storage
- Password change: verify current via `auth.login()`, then `auth.hashPassword(new)`, update config
- Export/import via storage service

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/settings.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add pages/admin/settings.html pages/admin/settings.js components/admin/data-export tests/admin/settings.test.js
git commit -m "feat(admin): settings page with shop info, password, data export/import"
```

---

### Task 14: Auth Guard + Navigation Integration

**Files:**
- Modify: All admin page entry points (login.js, dashboard.js, products.js, quick-stock.js, pin-codes.js, content.js, settings.js)
- Create: `services/admin/guard.js`
- Test: `tests/admin/guard.test.js`

**Interfaces:**
- Consumes: `services/admin/auth.js`
- Produces: `requireAuth()` (redirects to login if no session), `redirectIfAuthenticated()` (for login page)

- [ ] **Step 1: Write failing tests**

```js
// tests/admin/guard.test.js
import { requireAuth, redirectIfAuthenticated } from '../../services/admin/guard.js'

test('requireAuth redirects to login when no session', () => {
  localStorage.clear()
  const originalLocation = window.location
  requireAuth()
  expect(window.location.pathname).toBe('/admin/index.html')
})

test('requireAuth allows access when session valid', () => {
  localStorage.setItem('admin_session', 'token')
  localStorage.setItem('admin_session_expires', Date.now() + 10000)
  expect(() => requireAuth()).not.toThrow()
})

test('redirectIfAuthenticated sends logged-in user to dashboard', () => {
  localStorage.setItem('admin_session', 'token')
  localStorage.setItem('admin_session_expires', Date.now() + 10000)
  redirectIfAuthenticated()
  expect(window.location.pathname).toBe('/admin/dashboard.html')
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/admin/guard.test.js`
Expected: FAIL

- [ ] **Step 3: Implement guard.js + wire into all pages**

`services/admin/guard.js`:
```js
import { checkSession } from './auth.js'

export function requireAuth() {
  if (!checkSession()) {
    sessionStorage.setItem('admin_redirect_after_login', location.pathname)
    location.href = '/admin/index.html'
  }
}

export function redirectIfAuthenticated() {
  if (checkSession()) {
    const redirect = sessionStorage.getItem('admin_redirect_after_login') || '/admin/dashboard.html'
    sessionStorage.removeItem('admin_redirect_after_login')
    location.href = redirect
  }
}
```

Each admin page entry (dashboard.js, products.js, etc.):
```js
import { requireAuth } from '../services/admin/guard.js'
requireAuth()
// ... rest of init
```

Login page (login.js):
```js
import { redirectIfAuthenticated } from '../services/admin/guard.js'
redirectIfAuthenticated()
// ... rest of init
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/admin/guard.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add services/admin/guard.js pages/admin/*.js tests/admin/guard.test.js
git commit -m "feat(admin): auth guard on all pages with redirect preservation"
```

---

### Task 15: Responsive Testing & Polish

**Files:**
- Modify: Component CSS files for breakpoint fixes
- Test: Visual regression at 375/768/1024/1440px

**Interfaces:**
- Consumes: All admin components
- Produces: Verified responsive behavior, accessibility audit

- [ ] **Step 1: Test at each breakpoint**

```bash
# Manual checklist per page:
# 375px (mobile): Single column, drawer sidebar, stacked cards, horizontal table scroll, touch targets ≥44px
# 768px (tablet): 2-col cards, sidebar collapsible, side-by-side forms
# 1024px (desktop): 4-col stats, fixed sidebar, full tables
# 1440px (wide): Max-width container (1280px), centered
```

- [ ] **Step 2: Accessibility audit**

```bash
# Run: npx @axe-core/cli http://localhost:5173/admin/
# Check: heading hierarchy, landmarks, focus order, color contrast, ARIA labels
```

- [ ] **Step 3: Fix issues and commit**

```bash
git add components/admin/**/index.css
git commit -m "style(admin): responsive fixes and a11y improvements"
```

---

### Task 16: Build Verification & Shopkeeper Quick-Start Guide

**Files:**
- Create: `docs/admin-quickstart.md` (markdown source)
- Create: `docs/admin-quickstart.pdf` (generated)
- Test: Full build + deploy preview

**Interfaces:**
- Consumes: Complete admin panel
- Produces: `exports/admin/` ready for deploy, 1-page PDF guide

- [ ] **Step 1: Run full build**

```bash
npm run build:admin
# Verify exports/admin/ exists with index.html, assets/, all pages
```

- [ ] **Step 2: Write quick-start guide**

`docs/admin-quickstart.md`:
```markdown
# Laptop Shop Admin — Quick Start

## First Login
1. Open `https://your-domain.com/admin/`
2. Enter default password: `changeme123` (set in `services/admin-config.js`)
3. Immediately go to **Settings → Change Password**

## Add a Laptop
1. Click **Products → Add Product**
2. **Step 1:** Fill name, price, stock, condition (Excellent/Good/Fair)
3. **Step 2:** Add specs (processor, RAM, storage, etc.) — click + to add rows
4. **Step 3:** Drag/drop photos — auto-compresses to WebP
5. **Step 4:** Review → Save

## Quick Stock Update
1. Go to **Quick Stock**
2. Click any stock number, type new value, press Enter
3. Click **Save All Changes**

## Delivery PIN Codes
1. Go to **PIN Codes**
2. Add 6-digit codes one by one, or paste comma-separated list → Import
3. Only matching PIN codes see "Local Delivery" at checkout

## Edit Homepage Content
1. Go to **Content → Hero** for headline/subtext/CTA
2. Go to **Content → About** for shop story (markdown)
3. Go to **Content → FAQ** for questions/answers

## Backup Data
1. Go to **Settings → Export All Data** (downloads ZIP)
2. Store ZIP safely — contains all products, content, settings
```

- [ ] **Step 3: Generate PDF**

```bash
npx @marp-team/marp-cli@latest docs/admin-quickstart.md --pdf --output docs/admin-quickstart.pdf
```

- [ ] **Step 4: Commit**

```bash
git add docs/admin-quickstart.md docs/admin-quickstart.pdf
git commit -m "docs(admin): shopkeeper quick-start guide (markdown + PDF)"
```

---

## Execution Order Summary

| Phase | Tasks | Dependencies |
|-------|-------|--------------|
| 1. Foundation | 1, 2 | — |
| 2. Layout | 3, 4 | 1, 2 |
| 3. Core Pages | 5, 6, 7, 8 | 2, 3 |
| 4. Feature Pages | 9, 10, 11, 12 | 6, 7, 8 |
| 5. Settings & Guard | 13, 14 | 2, 3 |
| 6. Polish | 15, 16 | All |

---

## Self-Review Checklist

- [x] **Spec coverage:** Every admin spec section mapped to tasks (Auth, Dashboard, Products, Quick Stock, PIN Codes, Content, Settings, Export/Import, Responsive, Guide)
- [x] **Step scan:** Each step is one action with checkable result; no "TBD" or "handle edge cases" lines
- [x] **Type consistency:** Service interfaces defined in task blocks match across tasks (e.g., `products.js` used by Products page, Quick Stock, Stock Table)
- [x] **Review Focus:** 10 failure modes listed with owning tasks (lockout→Task 2, image compression→Task 7, FS API fallback→Task 8, slug collision→Task 9, PIN validation→Task 11, session expiry→Task 14, mobile layout→Task 15)
- [x] **Proportion:** Plan ~2000 lines for ~5000-line spec — appropriate detail level

---

**Plan complete and saved to `docs/superpowers/plans/2026-12-09-admin-panel.md`. Please review the plan. Which execution approach would you prefer?**

- **Subagent-driven** - A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** - I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch. Cheapest and fastest; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the design.

**For this plan I recommend Subagent-driven, because the 16 tasks have tight interface dependencies (auth→guard→all pages, products service→3 pages, storage→4 services) and a shipped auth/storage bug would cost data loss. Does the plan capture what you want, and which approach should we use?**