# product-data/

Structured product catalog as JSON files — **single source of truth** for the website.

**One JSON file per product/SKU:**

```json
{
  "slug": "hp-15s-eq2144au",
  "name": "HP 15s-eq2144au",
  "category": "laptop",
  "brand": "HP",
  "model": "15s-eq2144au",
  "price": 38999,
  "originalPrice": 45999,
  "currency": "INR",
  "condition": "Excellent",
  "conditionGrade": "Excellent",
  "warrantyMonths": 6,
  "stock": 3,
  "specifications": {
    "processor": "AMD Ryzen 5 5500U",
    "ram": "8 GB DDR4",
    "storage": "512 GB SSD",
    "display": "15.6\" FHD (1920×1080) Anti-glare",
    "graphics": "AMD Radeon Integrated",
    "battery": "3-cell 41 Wh, ~7 hrs claimed",
    "os": "Windows 11 Home",
    "ports": ["1× USB-C", "2× USB-A", "1× HDMI", "1× 3.5 mm"],
    "weight": "1.69 kg"
  },
  "images": {
    "main": "../product-images/hp-15s-eq2144au/main.webp",
    "gallery": [
      "../product-images/hp-15s-eq2144au/gallery-1.webp",
      "../product-images/hp-15s-eq2144au/gallery-2.webp"
    ],
    "thumbnail": "../product-images/hp-15s-eq2144au/thumbnail.webp"
  },
  "useCases": ["Student", "Office", "Coding"],
  "tags": ["refurbished", "ryzen5", "512gb-ssd"],
  "featured": true,
  "description": "Clean, tested, ready-to-ship laptop with 6-month shop warranty."
}
```

**Accessories** use the same schema with `category: "accessory"` and simpler specs.

**Services** use `category: "service"` and include `bookingFields` array.

Naming: `kebab-case-slug.json`. Keep one file per SKU — no monolithic catalog.json.