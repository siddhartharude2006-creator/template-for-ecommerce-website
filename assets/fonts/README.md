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
## Currently shipped
| File | Family / weight | Used by | Master |
|------|-----------------|---------|--------|
| `montserrat-latin-300.woff2` | Montserrat Light | `components/iso-hero` (subtitles, CTA) | `brand-kit/fonts/montserrat/` |
| `montserrat-latin-500.woff2` | Montserrat Medium | `components/iso-hero` (nav, body copy) | `brand-kit/fonts/montserrat/` |
| `montserrat-latin-800.woff2` | Montserrat ExtraBold | `components/iso-hero` (headline; preloaded on index) | `brand-kit/fonts/montserrat/` |

Montserrat is SIL OFL 1.1 (see `brand-kit/fonts/montserrat/OFL.txt`), taken from the `@fontsource/montserrat` 5.3.1 package, Latin subset.
| `inter-latin-var.woff2` | Inter (variable, 100–900) | body/UI text site-wide | `brand-kit/fonts/inter/` |
| `space-grotesk-latin-var.woff2` | Space Grotesk (variable, 300–700) | headings site-wide | `brand-kit/fonts/space-grotesk/` |

Inter 5.3.2 and Space Grotesk 5.3.1 come from `@fontsource-variable/*`, Latin subset, SIL OFL 1.1 (licences next to the masters in `brand-kit/fonts/`). Declared in `assets/css/global.css`.
