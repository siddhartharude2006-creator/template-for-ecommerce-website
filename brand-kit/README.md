# brand-kit/

Brand identity source files — the **canonical, editable masters** for all visual identity.

**Put here:**
- Logo master files (`.ai`, `.psd`, `.fig`, `.sketch`, `.svg` — layered, editable)
- Colour palette specs (HEX, RGB, CMYK, Pantone if used) with usage notes
- `placeholders/`: the drawings shown for products without a photo; copy them to `assets/images/` after a change
- Typography specs (font names, weights, sizes, line-height, fallback stack)
- Icon style guide (stroke weight, corner radius, grid size, naming)
- Brand voice/tone notes (for copy in `content/`)
- Any brand guidelines PDF or Figma link

**Do not put here:** exported/web-ready assets (those go to `assets/logos/`, `assets/icons/`, `assets/fonts/`, etc.).  
**Export rule:** every time you update a master here, re-export the web-ready versions to `assets/`.