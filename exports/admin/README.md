# public/

**Static files served as-is** at the site root — no build step touches these.

**Put here:**
- `favicon.ico` / `favicon.svg` / `apple-touch-icon.png`
- `manifest.json` — PWA manifest (name, icons, theme_color, start_url)
- `robots.txt` — allow all, sitemap reference
- `sitemap.xml` — generated at build/deploy time
- `.well-known/` — security.txt, assetlinks.json (if needed)
- `sw.js` — service worker (if using Workbox/custom SW)

**Do not put here:** component CSS/JS, product images, fonts — those live in `assets/`, `product-images/`, `components/`.