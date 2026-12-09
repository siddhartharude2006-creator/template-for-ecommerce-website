// Filters & Sorting module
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
        if (!specs.display || !specs.display.toLowerCase().includes(String(filterState.display).toLowerCase())) {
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
      minPrice: minRaw !== null && minRaw !== '' ? parseFloat(minRaw) : undefined,
      maxPrice: maxRaw !== null && maxRaw !== '' ? parseFloat(maxRaw) : undefined,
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
