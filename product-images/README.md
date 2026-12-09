# product-images/

Real photographs and web-optimized images for every product and variant.

**Organize by product slug:**

```
product-images/
├── hp-15s-eq2144au/          # one folder per laptop/accessory SKU
│   ├── main.webp             # hero image (800×600, WebP, ≤100 KB)
│   ├── gallery-1.webp        # angle shots, ports, keyboard, etc.
│   ├── gallery-2.webp
│   └── thumbnail.webp        # 300×225 for listing cards
├── dell-latitude-5420/
│   └── ...
└── accessories/
    ├── 65w-usbc-charger/
    │   └── ...
    └── laptop-backpack-15/
        └── ...
```

**Naming convention:** `kebab-case` slug + descriptive suffix (`main`, `gallery-1`, `thumbnail`).  
**Format:** WebP preferred; JPEG/PNG as fallback. Keep every file ≤150 KB after optimization.  
**Reference:** each product JSON in `product-data/` must list the exact relative paths used here.
