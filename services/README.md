# services/

**Client-side business logic & data fetching** — vanilla JS modules (ESM), no framework lock-in.

**Put here:**
- `api.js` — thin wrapper around `fetch` (error handling, auth headers, base URL)
- `cart.js` — add/remove/update, persist to localStorage, expose events
- `products.js` — load from `product-data/`, filter/sort/search helpers
- `filters.js` — brand, price, RAM, storage, processor, screen, condition, use-case
- `whatsapp.js` — build pre-filled WhatsApp URLs (product enquiry, service booking, order confirm)
- `delivery.js` — PIN-code check, delivery charge calc, pickup vs delivery logic
- `payments.js` — UPI intent, card redirect, COD eligibility
- `forms.js` — validation, submit to Formspree/Netlify/own endpoint
- `analytics.js` — lightweight event plumbing (GA4, Meta Pixel, custom)
- `utils.js` — currency formatting, slugify, debounce, date helpers
- `config.js` — API base, WhatsApp number, shop PIN codes, etc.

**Rules:** Pure ESM, no global pollution. Zero heavy deps. Single responsibility per module.