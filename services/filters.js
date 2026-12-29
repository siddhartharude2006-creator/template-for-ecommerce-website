// Filters & Sorting module

/** "Intel Core i7-11800H" → "Core i7", "AMD Ryzen 5 5500U" → "Ryzen 5", "Apple M1" → "Apple M1". */
export function processorFamily(processor) {
  const found = String(processor || '').match(/core\s*(?:ultra\s*)?i?\s*\d\b|ryzen\s*\d|apple\s*m\d|celeron|pentium|athlon|xeon/i);
  if (!found) return '';
  return found[0].replace(/\s+/g, ' ').replace(/\b(core|ultra|ryzen|apple|celeron|pentium|athlon|xeon|m)/gi, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
}

/** '15.6" FHD' → 15.6, '13.3-inch Retina' → 13.3 */
export function screenSize(display) {
  const found = String(display || '').match(/(\d{2}(?:\.\d)?)\s*(?:"|”|''|-?\s*inch)/i);
  return found ? Number(found[1]) : null;
}

/** "1 TB SSD" → 1024, so sizes sort by how big they are. */
export function capacityInGb(value) {
  const found = String(value || '').match(/(\d+(?:\.\d+)?)\s*(tb|gb)/i);
  return found ? Number(found[1]) * (found[2].toLowerCase() === 'tb' ? 1024 : 1) : 0;
}

export const BUDGET_STEPS = [20000, 25000, 30000, 35000, 45000, 60000, 85000];

const unique = (values) => [...new Set(values.filter(Boolean))];
const bySize = (a, b) => capacityInGb(a) - capacityInGb(b) || a.localeCompare(b);

/** The choices to offer for these laptops: nothing that would match none of them. */
export function laptopFilterOptions(laptops) {
  const prices = laptops.map((l) => Number(l.price));
  const count = (limit) => prices.filter((price) => price <= limit).length;
  return {
    brands: unique(laptops.map((l) => l.brand)).sort(),
    conditions: unique(laptops.map((l) => l.conditionGrade || l.condition)).sort(),
    // A step that adds no laptop to the one before it is not worth a line.
    budgets: BUDGET_STEPS.filter((step, i) => count(step) > (i ? count(BUDGET_STEPS[i - 1]) : 0)),
    rams: unique(laptops.map((l) => l.specifications?.ram)).sort(bySize),
    storages: unique(laptops.map((l) => l.specifications?.storage)).sort(bySize),
    processors: unique(laptops.map((l) => processorFamily(l.specifications?.processor))).sort(),
    screens: unique(laptops.map((l) => screenSize(l.specifications?.display))).sort((a, b) => a - b),
    useCases: unique(laptops.flatMap((l) => l.useCases || [])).sort(),
  };
}

const rupees = (amount) => `₹${Number(amount).toLocaleString('en-IN')}`;

/** The filters in force, as short labels a customer can remove one at a time. */
export function activeFilterLabels(state = {}) {
  const labels = {
    brand: (v) => v,
    condition: (v) => `${v} condition`,
    minPrice: (v) => `Over ${rupees(v)}`,
    maxPrice: (v) => `Under ${rupees(v)}`,
    ram: (v) => `RAM: ${v}`,
    storage: (v) => `Storage: ${v}`,
    processor: (v) => v,
    gpu: (v) => `${v} graphics`,
    display: (v) => `${v}" screen`,
    useCase: (v) => `For ${v}`,
  };
  const active = Object.entries(labels)
    .filter(([key]) => state[key] !== undefined && state[key] !== '')
    .map(([key, label]) => ({ key, label: label(state[key]) }));
  (state.useCases || []).forEach((v) => active.push({ key: 'useCases', value: v, label: `For ${v}` }));
  return active;
}
export const filters = {
  // Apply filters and sorting to a product list
  apply(products, filterState = {}) {
    const filtered = products.filter((product) => {
      const specs = product.specifications || {};

      if (filterState.brand) {
        if (!product.brand || product.brand.toLowerCase() !== String(filterState.brand).toLowerCase()) {
          return false;
        }
      }

      if (filterState.condition) {
        const grade = (product.conditionGrade || product.condition || '').toLowerCase();
        if (grade !== String(filterState.condition).toLowerCase()) {
          return false;
        }
      }

      if (filterState.useCase) {
        const wanted = String(filterState.useCase).toLowerCase();
        const matches =
          Array.isArray(product.useCases) &&
          product.useCases.some((u) => u.toLowerCase() === wanted);
        if (!matches) return false;
      }

      if (Array.isArray(filterState.useCases) && filterState.useCases.length) {
        const wanted = filterState.useCases.map((u) => u.toLowerCase());
        const matches =
          Array.isArray(product.useCases) &&
          product.useCases.some((u) => wanted.includes(u.toLowerCase()));
        if (!matches) return false;
      }

      if (filterState.minPrice !== undefined && filterState.minPrice !== '' && !Number.isNaN(Number(filterState.minPrice))) {
        if (Number(product.price) < Number(filterState.minPrice)) return false;
      }
      if (filterState.maxPrice !== undefined && filterState.maxPrice !== '' && !Number.isNaN(Number(filterState.maxPrice))) {
        if (Number(product.price) > Number(filterState.maxPrice)) return false;
      }

      if (filterState.ram) {
        if (!specs.ram || !specs.ram.toLowerCase().includes(String(filterState.ram).toLowerCase())) {
          return false;
        }
      }

      if (filterState.storage) {
        if (!specs.storage || !specs.storage.toLowerCase().includes(String(filterState.storage).toLowerCase())) {
          return false;
        }
      }

      if (filterState.processor) {
        if (!specs.processor || !specs.processor.toLowerCase().includes(String(filterState.processor).toLowerCase())) {
          return false;
        }
      }

      if (filterState.gpu) {
        if (!specs.graphics || !specs.graphics.toLowerCase().includes(String(filterState.gpu).toLowerCase())) {
          return false;
        }
      }

      if (filterState.display) {
        // By size, so 14 does not also match a 1440p screen.
        if (screenSize(specs.display) !== Number(filterState.display)) {
          return false;
        }
      }

      return true;
    });

    const sortBy = filterState.sort || '';
    if (sortBy === 'price-asc') {
      return [...filtered].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'price-desc') {
      return [...filtered].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    if (sortBy === 'warranty-desc') {
      return [...filtered].sort((a, b) => Number(b.warrantyMonths || 0) - Number(a.warrantyMonths || 0));
    }
    if (sortBy === 'featured') {
      return [...filtered].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }

    return filtered;
  },

  // Get unique filter options from products
  getOptions(products) {
    if (!products || !products.length) return {};

    return {
      brands: [...new Set(products.map((p) => p.brand).filter(Boolean))].sort(),
      conditions: [...new Set(products.map((p) => p.conditionGrade || p.condition).filter(Boolean))].sort(),
      useCases: [...new Set(products.flatMap((p) => p.useCases || []))].sort(),
      rams: [...new Set(products.map((p) => p.specifications?.ram).filter(Boolean))].sort(),
      storages: [...new Set(products.map((p) => p.specifications?.storage).filter(Boolean))].sort(),
    };
  },

  // Parse URL query parameters into filter state
  parseUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const minRaw = params.get('minPrice');
    const maxRaw = params.get('maxPrice');
    return {
      brand: params.get('brand') || undefined,
      // Anything that isn't a number is no limit at all.
      minPrice: Number.isFinite(parseFloat(minRaw)) ? parseFloat(minRaw) : undefined,
      maxPrice: Number.isFinite(parseFloat(maxRaw)) ? parseFloat(maxRaw) : undefined,
      condition: params.get('condition') || undefined,
      useCase: params.get('useCase') || undefined,
      useCases: params.getAll('useCase[]'),
      ram: params.get('ram') || undefined,
      storage: params.get('storage') || undefined,
      processor: params.get('processor') || undefined,
      gpu: params.get('gpu') || undefined,
      display: params.get('display') || undefined,
      sort: params.get('sort') || undefined,
    };
  },

  // Convert filter state to URL query string
  stringifyParams(filterState = {}) {
    const params = new URLSearchParams();

    if (filterState.brand) params.append('brand', filterState.brand);
    if (filterState.minPrice !== undefined && filterState.minPrice !== '') params.append('minPrice', filterState.minPrice);
    if (filterState.maxPrice !== undefined && filterState.maxPrice !== '') params.append('maxPrice', filterState.maxPrice);
    if (filterState.condition) params.append('condition', filterState.condition);
    if (filterState.useCase) params.append('useCase', filterState.useCase);
    if (filterState.useCases && filterState.useCases.length) {
      filterState.useCases.forEach((c) => params.append('useCase[]', c));
    }
    if (filterState.ram) params.append('ram', filterState.ram);
    if (filterState.storage) params.append('storage', filterState.storage);
    if (filterState.processor) params.append('processor', filterState.processor);
    if (filterState.gpu) params.append('gpu', filterState.gpu);
    if (filterState.display) params.append('display', filterState.display);
    if (filterState.sort) params.append('sort', filterState.sort);

    return params.toString();
  },
};
