# Laptop Shop E-Commerce Website — Project Instructions

## Project Overview
This is a modern, mobile-friendly e-commerce website for a local laptop seller.

**Shop details:**
- Name: `[Shop Name]` — replace in `services/config.js` and `content/`
- Location: `[Shop Address]`, `[City/Area]`
- Phone: `[Phone Number]`
- WhatsApp: `[WhatsApp Number]`
- Google Maps: `[Maps Link]`

**What the shop sells:**
1. **Refurbished / Used Laptops** — tested, graded (Excellent / Good / Fair), 6-month shop warranty
2. **Accessories** — chargers, bags, mice, keyboards, RAM, SSDs, cooling pads, hubs
3. **Repair & Upgrade Services** — RAM/SSD upgrades, Windows install, cleaning, trade-ins

**Fulfillment:** store pickup + local delivery (selected PIN codes only)

---

## Design System
- **Palette:** Dark Blue (`#0B1D3A`), White (`#FFFFFF`), Accent Green (`#10B981`) or Orange (`#F97316`)
- **Fonts:** Inter (body/UI), Space Grotesk (headings) — self-hosted WOFF2 in `assets/fonts/`
- **Icons:** Stroke-based SVG sprite in `assets/icons/` (24×24, `currentColor`)
- **Components:** BEM-style scoped CSS in `components/` (`.c-button`, `.c-product-card`, etc.)
- **Responsive:** Mobile-first, breakpoints at 640 / 1024 / 1280 px
- **Accessibility:** Semantic HTML5, ARIA labels, focus outlines, 4.5:1 contrast

---

## Folder Map (single source of truth)

| Folder | Purpose |
|--------|---------|
| `designs/` | Wireframes, mockups, colour/typography specs — **no code** |
| `product-images/` | Real photos, per-SKU folders, WebP ≤150 KB |
| `product-data/` | **One JSON per SKU** — specs, price, stock, images, condition, warranty |
| `brand-kit/` | Master logo/colour/font files (AI, Figma, PSD) — **edit here, export to assets/** |
| `content/` | Marketing copy (.md) — headlines, about, FAQ, button labels, WhatsApp prefills |
| `policies/` | Binding legal text (.md) — shipping, returns, warranty, privacy, terms |
| `assets/` | **Web-ready exports only** — logos, banners, icons, fonts, badges |
| `components/` | Re-usable UI blocks (HTML/CSS/JS per component) |
| `pages/` | Full page templates composing components |
| `services/` | Vanilla JS modules (cart, products, filters, WhatsApp, delivery, payments) |
| `public/` | Root-static files (favicon, manifest, robots, sitemap, SW) |
| `exports/` | **Build output** — deploy this folder (git-ignored) |

---

## Data Conventions
- **SKU slug:** `kebab-case` (e.g., `hp-15s-eq2144au`)
- **Product JSON** (`product-data/<slug>.json`) includes:
  - `specifications` object with all laptop specs
  - `images` object with relative paths to `product-images/<slug>/`
  - `conditionGrade`: `"Excellent" | "Good" | "Fair"`
  - `warrantyMonths`: number
  - `useCases`: array of `"Student" | "Office" | "Coding" | "Gaming" | "Business"`
  - `stock`: integer
- **Images:** WebP preferred; `main` (800×600), `gallery-*`, `thumbnail` (300×225)
- **No monolithic catalog** — one file per SKU

---

## Key User Flows
1. **Browse → Filter → Product Detail → Add to Cart → Checkout → Pickup/Delivery**
2. **Service Booking:** form → WhatsApp confirm → shop visit
3. **High-value laptop orders:** WhatsApp/call confirmation before fulfilment
4. **Local delivery:** PIN-code check at cart/checkout

---

## Payment Options (displayed at checkout)
- UPI (intent deep-link)
- Credit / Debit / RuPay cards (redirect)
- Net Banking
- Cash or UPI at store pickup
- Cash on Delivery (approved nearby PIN codes only)

---

## Technical Stack (beginner-friendly)
- **No framework** — vanilla HTML/CSS/JS (ESM)
- **Build:** Vite / esbuild / 11ty (your choice) → outputs to `exports/`
- **CSS:** Custom properties, mobile-first, scoped per component
- **JS:** ESM modules in `services/`, `data-component` hooks in markup
- **SEO:** Meta tags, JSON-LD (Product, LocalBusiness, FAQPage), sitemap.xml
- **Performance:** Self-hosted WOFF2, WebP images, hashed assets, service worker

---

## Placeholders to Replace
Search/replace these tokens across the project:
- `[Shop Name]`
- `[Shop Address]`
- `[City/Area]`
- `[Phone Number]`
- `[WhatsApp Number]`
- `[Maps Link]`
- `[Delivery PIN Codes]` (comma-separated list in `services/config.js`)

---

## How to Update
| Task | Where |
|------|-------|
| Add a laptop | 1. Photos → `product-images/<slug>/`  2. Specs → `product-data/<slug>.json` |
| Change price/stock | Edit `product-data/<slug>.json` |
| Update hero text | Edit `content/hero-headlines.md` |
| Change policy | Edit `policies/<policy>.md` |
| Tweak colours/fonts | Edit `brand-kit/` → re-export to `assets/` |
| Add a page | Create `pages/new-page.html` + compose components |

---

## Build & Deploy
```bash
# Example with Vite
npm create vite@latest . -- --template vanilla
# Configure vite.config.js to read from pages/, components/, services/, assets/
npm run build   # writes to exports/
# Deploy exports/ to Netlify / Vercel / GitHub Pages / your server
```
Add `exports/` to `.gitignore`.

---

## Code Quality Rules
- Clean, reusable, responsive, SEO-friendly
- One responsibility per component/module
- Scoped CSS (`.c-<component>-<element>`)
- ESM only, no global pollution
- Accessible by default (semantic HTML, ARIA, focus styles)
- Mobile-first, test at 375 / 768 / 1024 / 1440 px
- No hard-coded business data — all in config/content/product-data

---

## WhatsApp Integration
All CTA buttons use `services/whatsapp.js` to build pre-filled URLs:
- Product enquiry: `"Hi, I'm interested in the <Product Name> (<slug>). Price: ₹<price>. Is it available?"`
- Service booking: `"Hi, I'd like to book a <service> for my <brand> <model>. Issue: <details>."`
- Order confirmation (high-value): `"Hi, I've placed order #<id> for <product>. Please confirm pickup/delivery."`

---

## Local Delivery Logic
- `services/delivery.js` checks `config.deliveryPinCodes` array
- If match → show "Local Delivery" with charge & ETA
- Else → only "Store Pickup" available
- Admin updates PIN codes in `services/config.js`

---

## Warranty Display
Every laptop product page shows:
- Condition badge (Excellent / Good / Fair)
- Warranty period (default 6 months from `warrantyMonths`)
- "Tested & Verified" trust badge
- "Local Support" badge

---

## Notes for AI Assistants
- **Never** commit to `exports/` — it's a build artifact
- **Never** edit `assets/` directly — edit `brand-kit/` and re-export
- **Always** keep one JSON per SKU in `product-data/`
- **Reference** images via relative paths from `product-data/` JSON
- **Components** are self-contained; pages compose them
- **Services** are pure ESM; import in pages or other services

---

*Generated for Claude Code — keep this file updated as the project evolves.*