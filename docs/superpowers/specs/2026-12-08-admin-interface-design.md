# Admin Interface Design — Laptop Shop E-Commerce

**Date:** 2026-12-08  
**Status:** Draft — awaiting approval

---

## Intent & Why

The shopkeeper (non-technical, zero coding knowledge) needs a click-only, form-based admin interface to:
- Add/edit/delete products (laptops, accessories, services)
- Update stock quantities quickly
- Manage delivery PIN codes
- Edit content (hero headlines, about page, FAQ)
- All without writing code or touching JSON files directly

**User quote:** *"the shopkeeper dont under stand coding atall"*

---

## Goals

- **Zero coding required** — pure form UI, no JSON editing
- **Single-page dashboard** with tabbed sections for each domain
- **Persisted via localStorage + JSON export/import** (no backend needed)
- **Matches existing design system** (Inter/Space Grotesk, dark blue/white/accent green)
- **Mobile-responsive** — shopkeeper may use phone/tablet

## Non-Goals

- No user management / roles (single shopkeeper)
- No database / server — client-only
- No image upload to server — base64 in JSON or local file reference
- No order management (handled via WhatsApp)

## Anti-Goals

- No technical jargon in UI (no "SKU", "JSON", "localStorage")
- No raw code editors
- No multi-step wizards — single form per task

---

## Constraints

| Constraint | Detail |
|------------|--------|
| Stack | Vanilla JS (ESM), Vite build, scoped CSS |
| Auth | Simple password + localStorage session |
| Data | Individual JSON files in `product-data/` (one per SKU) |
| Images | Client-side WebP compression via canvas → base64 in JSON |
| Deploy | Build to `exports/admin/` |
| Accessibility | Semantic HTML, ARIA, 4.5:1 contrast, focus outlines |

---

## Approaches Considered

| Approach | Description | Trade-offs | Decision |
|----------|-------------|------------|----------|
| **A: Separate `/admin/` folder** | Own entry point, own Vite config, builds to `exports/admin/` | Clean separation, own build, shopkeeper bookmarks `/admin/` | ✅ **Chosen** |
| B: Admin tab in main site | Hidden route in main app, same build | Simpler deploy, but couples admin to customer code | ❌ Rejected — security & separation |
| C: Separate repo | Fully independent | Overkill for single-user admin | ❌ Rejected |

**Why A wins:** Complete isolation, shopkeeper gets a simple URL (`/admin/`), no risk of admin code leaking to customer bundle, independent deploy if needed.

---

## Design — Pages & Components

### Page Structure (`/admin/`)

```
/admin/
├── index.html          → Login page
├── dashboard.html      → Main dashboard (tabs)
├── products.html       → Product CRUD (laptops/accessories/services)
├── quick-stock.html    → Inline stock table (all products)
├── pin-codes.html      → Delivery PIN code manager
├── content.html        → Hero, About, FAQ editor
└── settings.html       → Password change, data export/import
```

### Components (in `/admin/components/`)

| Component | Purpose |
|-----------|---------|
| `admin-header` | Logo, shop name, logout, current tab highlight |
| `admin-sidebar` | Vertical nav: Dashboard, Products, Stock, PIN Codes, Content, Settings |
| `product-form` | Unified form: type selector → conditional fields (laptop specs vs accessory vs service) |
| `stock-table` | Sortable table: Product | Type | Stock | Edit (inline) |
| `pin-code-form` | Add/remove PIN codes with comma-separated bulk paste |
| `content-editor` | Markdown textarea + live preview for hero/about/FAQ |
| `data-export` | "Download All Data" button (JSON zip), "Import" file picker |
| `toast` | Success/error notifications (non-blocking) |

### Data Layer (`/admin/services/`)

| Module | Responsibility |
|--------|----------------|
| `auth.js` | `login(password)`, `logout()`, `requireAuth()` — localStorage session |
| `products.js` | `loadAll()`, `save(product)`, `delete(slug)`, `updateStock(slug, qty)` |
| `pinCodes.js` | `load()`, `save(array)`, `validate(pincode)` |
| `content.js` | `load(file)`, `save(file, markdown)` — reads/writes `content/*.md` |
| `storage.js` | `exportAll()`, `importAll(file)` — bundles product-data + content + config |
| `image.js` | `compressToWebP(file, maxKB=150)` → base64 data URL |

---

## Product Form — Field Map

**Type: Laptop**
- Basic: Name, Slug (auto from name), Brand, Model, Price (₹), Condition (Excellent/Good/Fair), Warranty (months), Stock
- Specs: Processor, RAM, Storage, GPU, Screen, OS, Battery, Weight, Ports, Webcam, Keyboard, Color
- Use Cases: checkboxes (Student, Office, Coding, Gaming, Business)
- Images: Main (required), Gallery (up to 5), Thumbnail (auto from main)

**Type: Accessory**
- Basic: Name, Slug, Category (Charger/Bag/Mouse/Keyboard/RAM/SSD/Cooling Pad/Hub), Price, Stock
- Specs: Compatibility (free text), Warranty (months)
- Images: Main, Gallery

**Type: Service**
- Basic: Name, Slug, Category (RAM Upgrade/SSD Upgrade/Windows Install/Cleaning/Trade-in), Price, Duration (e.g., "2 hours")
- Description: Markdown textarea
- No images needed

---

## Auth Flow

1. Shopkeeper visits `/admin/` → redirects to `index.html` if no session
2. Enters password (stored as hash in localStorage, default from `config.js`)
3. On success → `localStorage.setItem('admin_session', token)` → redirect to `dashboard.html`
4. All other pages check `requireAuth()` on load
5. Logout clears session

---

## Data Persistence — No Backend

| Action | Mechanism |
|--------|-----------|
| Save product | Write JSON to `product-data/<slug>.json` via `storage.js` → triggers download (browser saves file) |
| Bulk export | `exportAll()` → creates ZIP with all JSON + content + config → download |
| Bulk import | File picker → unzip → validate → overwrite `product-data/`, `content/`, `config.js` |
| Stock quick-edit | Inline edit in table → `updateStock(slug, qty)` → download updated JSON |
| PIN codes | Edit in `pin-codes.html` → `save(array)` → download updated `config.js` |

**Note:** Since browser cannot write to filesystem directly, every save triggers a **file download**. Shopkeeper clicks "Save" → file downloads → they drag it into the correct folder (or we provide a "Save to Folder" helper using File System Access API where supported). For MVP: download + instructions.

---

## Visual Sketch — Dashboard

```
┌─────────────────────────────────────────────────────────────┐
│ [Logo] Laptop Shop Admin                    [Logout]        │
├──────────────┬──────────────────────────────────────────────┤
│  NAV         │  CONTENT                                     │
│  ────────    │  ┌────────────────────────────────────────┐  │
│  ▸ Dashboard │  │  Quick Stats                            │  │
│   Products   │  │  ┌─────────┐ ┌─────────┐ ┌─────────┐   │  │
│   Quick Stock│  │  │ 14 Laptops│ │ 8 Access. │ │ 4 Services│  │
│   PIN Codes  │  │  └─────────┘ └─────────┘ └─────────┘   │  │
│   Content    │  │                                         │  │
│   Settings   │  │  Low Stock Alerts (≤2):                 │  │
│              │  │  • hp-15s-eq2144au — 1 left            │  │
│              │  │  • dell-inspiron-3520 — 0 left         │  │
│              │  └────────────────────────────────────────┘  │
└──────────────┴──────────────────────────────────────────────┘
```

---

## Visual Sketch — Product Form (Laptop)

```
┌─────────────────────────────────────────────────────────────┐
│ Add Laptop                                    [Cancel] [Save]│
├─────────────────────────────────────────────────────────────┤
│ Type: [Laptop ▼]  Brand: [HP          ]  Model: [15s-eq...]│
│ Price (₹): [45990]  Condition: [Excellent ▼] Warranty: [6] │
│ Stock: [5]                                                    │
│ ────────────────────────────────────────────────────────── │
│ Specifications                                               │
│ Processor: [Intel Core i5-1235U        ]  RAM: [8 GB ▼]    │
│ Storage: [512 GB SSD ▼]  GPU: [Integrated ▼] Screen: [15.6"]│
│ OS: [Windows 11 Home ▼]  Battery: [41 Wh]  Weight: [1.69]  │
│ Ports: [USB-C, 2×USB-A, HDMI, 3.5mm]  Webcam: [720p ▼]     │
│ Keyboard: [Backlit ▼]  Color: [Silver       ]              │
│ ────────────────────────────────────────────────────────── │
│ Use Cases:  ☑ Student  ☑ Office  ☐ Coding  ☐ Gaming  ☐ Biz │
│ ────────────────────────────────────────────────────────── │
│ Images:  [Upload Main]  [Upload Gallery 1]  [Upload Gal 2] │
└─────────────────────────────────────────────────────────────┘
```

---

## What's Left to Builder

- Implement Vite config for `/admin/` (separate entry, output to `exports/admin/`)
- Build all components with scoped CSS (`.c-admin-<component>`)
- Wire ESM imports in each page
- Implement localStorage auth + session check
- Implement File System Access API fallback + download fallback
- Add client-side WebP compression (canvas)
- Test at 375 / 768 / 1024 / 1440 px
- Write shopkeeper quick-start guide (1-page PDF)

---

## Approval Request

**Please confirm:**
1. Approach A (separate `/admin/` folder) ✓
2. Download-based persistence (no backend) ✓
3. Product form field map covers all laptop/accessory/service needs
4. Auth: simple password + localStorage ✓
5. Visual design matches existing design system ✓

Once approved, I'll invoke `superpowers:writing-plans` for the implementation plan.