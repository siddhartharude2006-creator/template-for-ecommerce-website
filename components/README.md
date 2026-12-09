# components/

**Re-usable UI building blocks** — each component in its own folder with its own HTML/CSS/JS.

**Structure per component:**
```
components/
├── button/
│   ├── button.html
│   ├── button.css
│   ├── button.js
│   └── README.md
├── product-card/
├── header/
├── footer/
├── navbar/
├── hero-banner/
├── filter-sidebar/
├── cart-drawer/
├── whatsapp-fab/
├── trust-badges/
├── pagination/
├── star-rating/
├── condition-badge/
├── price-display/
└── ...
```

**Rules:** One job per component. Scoped styles (`.c-button`, `.c-product-card`). JS uses `data-component="..."` hooks. Document variants in component README.