# assets/fonts/

**Self-hosted web font files** (WOFF2 only) — no external font requests on the live site.

**Put here:**
- `inter-var.woff2` — variable font (weights 100–900) for body/UI
- `inter-var-italic.woff2`
- `space-grotesk-var.woff2` — display headings (weights 300–700)
- `space-grotesk-var-italic.woff2`

**Source:** Google Fonts downloads or `brand-kit/` master OT/TTF → convert with `woff2_compress`.

**CSS usage (in `components/` or global styles):**
```css
@font-face {
  font-family: 'Inter';
  src: url('/assets/fonts/inter-var.woff2') format('woff2-variations');
  font-weight: 100 900;
  font-display: swap;
}
```

**Do not put here:** TTF/OTF/EOT/WOFF — only WOFF2 for production.